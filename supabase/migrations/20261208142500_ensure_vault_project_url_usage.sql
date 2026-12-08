-- Migration: Eliminar URLs hardcodeadas en funciones SQL existentes
-- Garantiza que las bases de datos ya migradas usen Vault (supabase_url) o app.settings.supabase_url

CREATE OR REPLACE FUNCTION public.get_project_url()
RETURNS TEXT AS $$
    SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'supabase_url' LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER SET search_path = vault, public;

CREATE OR REPLACE FUNCTION public.trigger_sync_exchange_rates()
RETURNS VOID AS $$
DECLARE
    project_url TEXT;
BEGIN
    BEGIN
        SELECT public.get_project_url() INTO project_url;
    EXCEPTION WHEN OTHERS THEN
        project_url := NULL;
    END;

    IF project_url IS NULL OR project_url = '' THEN
        project_url := NULLIF(current_setting('app.settings.supabase_url', true), '');
    END IF;

    IF project_url IS NULL OR project_url = '' THEN
        RAISE WARNING 'Secret supabase_url no configurado en Vault; omitiendo sync-exchange-rates.';
        RETURN;
    END IF;

    PERFORM net.http_post(
        url := (project_url || '/functions/v1/sync-exchange-rates'),
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.process_repush_queue()
RETURNS VOID AS $$
DECLARE
    r RECORD;
    next_interval INTERVAL;
    v_project_url TEXT;
BEGIN
    v_project_url := COALESCE(
        public.get_project_url(),
        NULLIF(current_setting('app.settings.supabase_url', true), '')
    );

    IF v_project_url IS NULL OR v_project_url = '' THEN
        RAISE WARNING 'Secret supabase_url no configurado en Vault; omitiendo process_repush_queue.';
        RETURN;
    END IF;

    FOR r IN
        SELECT sr.*, n.title, n.message, n.user_id, n.type, n.is_read
        FROM public.scheduled_repush sr
        JOIN public.notifications n ON sr.notification_id = n.id
        WHERE sr.next_push_at <= NOW() AND sr.status = 'pending'
    LOOP
        IF r.is_read = true THEN
            UPDATE public.scheduled_repush SET status = 'cancelled' WHERE id = r.id;
            CONTINUE;
        END IF;

        PERFORM net.http_post(
            url := (v_project_url || '/functions/v1/send-notification'),
            headers := '{"Content-Type": "application/json"}'::jsonb,
            body := jsonb_build_object(
                'type', 'RETRY',
                'notification_id', r.notification_id,
                'record', jsonb_build_object(
                    'title', r.title,
                    'message', r.message,
                    'user_id', r.user_id,
                    'type', r.type
                )
            )
        );

        next_interval := public.get_next_repush_interval(r.interval_index);

        IF next_interval IS NOT NULL THEN
            UPDATE public.scheduled_repush
            SET next_push_at = NOW() + next_interval,
                interval_index = r.interval_index + 1
            WHERE id = r.id;
        ELSE
            UPDATE public.scheduled_repush SET status = 'sent' WHERE id = r.id;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.handle_new_notification_push()
RETURNS TRIGGER AS $$
DECLARE
    v_project_url TEXT;
BEGIN
  IF NEW.type = 'reminder' THEN
    v_project_url := COALESCE(
        public.get_project_url(),
        NULLIF(current_setting('app.settings.supabase_url', true), '')
    );

    IF v_project_url IS NOT NULL AND v_project_url <> '' THEN
      PERFORM net.http_post(
          url := (v_project_url || '/functions/v1/send-notification'),
          headers := '{"Content-Type": "application/json"}'::jsonb,
          body := jsonb_build_object(
            'type', 'INSERT',
            'table', 'notifications',
            'record', row_to_json(NEW),
            'schema', 'public'
          )
      );
    ELSE
      RAISE WARNING 'Secret supabase_url no configurado en Vault; omitiendo push inicial.';
    END IF;

    INSERT INTO public.scheduled_repush (notification_id, next_push_at, interval_index)
    VALUES (NEW.id, NOW() + INTERVAL '2 hours', 1);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
