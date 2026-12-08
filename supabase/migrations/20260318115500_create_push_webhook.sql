CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.handle_new_notification_push()
RETURNS trigger AS $$
DECLARE
  v_project_url TEXT;
BEGIN
  -- Solo disparamos la funcion Edge si es un recordatorio y existe URL en Vault o settings
  IF NEW.type = 'reminder' THEN
    BEGIN
      SELECT decrypted_secret INTO v_project_url
      FROM vault.decrypted_secrets
      WHERE name = 'supabase_url'
      LIMIT 1;
    EXCEPTION WHEN OTHERS THEN
      v_project_url := NULL;
    END;

    IF v_project_url IS NULL OR v_project_url = '' THEN
      v_project_url := NULLIF(current_setting('app.settings.supabase_url', true), '');
    END IF;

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
      RAISE WARNING 'Secret supabase_url no configurado en Vault; omitiendo push webhook.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_push_notification ON public.notifications;
CREATE TRIGGER tr_push_notification
AFTER INSERT ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_notification_push();
