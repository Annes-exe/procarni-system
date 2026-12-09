-- Migration: Consolidar unidades de medida hacia FK (unit_id -> units_of_measure.id)
-- 1. Mapea abreviaturas y plurales exactos (KG->KILO, LT->LITRO, MT->METRO, UND->UNIDAD, etc.) en todas las tablas.
-- 2. Sincroniza unit_id y unit / unit_name en todos los registros históricos y futuros mediante trigger.
-- 3. Elimina únicamente los duplicados sinónimos ya consolidados; unidades distintas históricas (ej. GR, TON) permanecen con is_active = false.

CREATE OR REPLACE FUNCTION public.canonical_unit_name(p_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE UPPER(TRIM(COALESCE(p_name, '')))
        WHEN 'KG' THEN 'KILO'
        WHEN 'KG.' THEN 'KILO'
        WHEN 'KGS' THEN 'KILO'
        WHEN 'KL' THEN 'KILO'
        WHEN 'KLS' THEN 'KILO'
        WHEN 'KILO' THEN 'KILO'
        WHEN 'KILOS' THEN 'KILO'
        WHEN 'KILOGRAMO' THEN 'KILO'
        WHEN 'KILOGRAMOS' THEN 'KILO'
        WHEN 'LT' THEN 'LITRO'
        WHEN 'LT.' THEN 'LITRO'
        WHEN 'LTS' THEN 'LITRO'
        WHEN 'L' THEN 'LITRO'
        WHEN 'LITRO' THEN 'LITRO'
        WHEN 'LITROS' THEN 'LITRO'
        WHEN 'MT' THEN 'METRO'
        WHEN 'MT.' THEN 'METRO'
        WHEN 'MTS' THEN 'METRO'
        WHEN 'MTS.' THEN 'METRO'
        WHEN 'M' THEN 'METRO'
        WHEN 'METRO' THEN 'METRO'
        WHEN 'METROS' THEN 'METRO'
        WHEN 'UND' THEN 'UNIDAD'
        WHEN 'UND.' THEN 'UNIDAD'
        WHEN 'UNDS' THEN 'UNIDAD'
        WHEN 'UNID' THEN 'UNIDAD'
        WHEN 'UNIDS' THEN 'UNIDAD'
        WHEN 'UN' THEN 'UNIDAD'
        WHEN 'U' THEN 'UNIDAD'
        WHEN 'UNIDAD' THEN 'UNIDAD'
        WHEN 'UNIDADES' THEN 'UNIDAD'
        WHEN 'PZA' THEN 'UNIDAD'
        WHEN 'PIEZA' THEN 'UNIDAD'
        WHEN 'PIEZAS' THEN 'UNIDAD'
        WHEN 'CAJA' THEN 'CAJA'
        WHEN 'CAJAS' THEN 'CAJA'
        WHEN 'CJ' THEN 'CAJA'
        WHEN 'CJA' THEN 'CAJA'
        WHEN 'CJAS' THEN 'CAJA'
        WHEN 'PAILA' THEN 'PAILA'
        WHEN 'PAILAS' THEN 'PAILA'
        WHEN 'PAR' THEN 'PAR'
        WHEN 'PARES' THEN 'PAR'
        WHEN 'SACO' THEN 'SACO'
        WHEN 'SACOS' THEN 'SACO'
        WHEN 'TAMBOR' THEN 'TAMBOR'
        WHEN 'TAMBORES' THEN 'TAMBOR'
        WHEN 'TMB' THEN 'TAMBOR'
        WHEN 'BULTO' THEN 'BULTO'
        WHEN 'BULTOS' THEN 'BULTO'
        WHEN 'BTO' THEN 'BULTO'
        WHEN 'BTOS' THEN 'BULTO'
        ELSE NULLIF(UPPER(TRIM(COALESCE(p_name, ''))), '')
    END;
$$;

DO $$
DECLARE
    v_allowed_units TEXT[] := ARRAY[
        'METRO',
        'CAJA',
        'KILO',
        'LITRO',
        'UNIDAD',
        'PAILA',
        'PAR',
        'SACO',
        'TAMBOR',
        'BULTO'
    ];
    v_unit_name TEXT;
    v_syn_rec RECORD;
BEGIN
    -- A. Asegurar que existan las 10 unidades canónicas activas
    FOREACH v_unit_name IN ARRAY v_allowed_units
    LOOP
        IF NOT EXISTS (
            SELECT 1
            FROM public.units_of_measure
            WHERE UPPER(TRIM(name)) = v_unit_name
        ) THEN
            INSERT INTO public.units_of_measure (name, is_active)
            VALUES (v_unit_name, true);
        ELSE
            UPDATE public.units_of_measure
            SET name = v_unit_name,
                is_active = true
            WHERE UPPER(TRIM(name)) = v_unit_name
              AND (name <> v_unit_name OR is_active IS DISTINCT FROM true);
        END IF;
    END LOOP;

    -- B. Desactivar cualquier otra unidad fuera de las 10 permitidas
    UPDATE public.units_of_measure
    SET is_active = false
    WHERE UPPER(TRIM(name)) <> ALL (v_allowed_units)
      AND is_active IS DISTINCT FROM false;

    -- C. Consolidar FKs (unit_id) de filas sinónimas hacia la fila canónica correspondiente
    FOR v_syn_rec IN
        SELECT
            old_u.id AS old_id,
            canon_u.id AS canon_id,
            canon_u.name AS canon_name
        FROM public.units_of_measure old_u
        JOIN public.units_of_measure canon_u
          ON UPPER(TRIM(canon_u.name)) = public.canonical_unit_name(old_u.name)
         AND canon_u.id <> old_u.id
        WHERE UPPER(TRIM(canon_u.name)) = ANY (v_allowed_units)
    LOOP
        UPDATE public.materials
        SET unit_id = v_syn_rec.canon_id,
            unit = v_syn_rec.canon_name
        WHERE unit_id = v_syn_rec.old_id;

        -- Preservar specification si la fila canónica ya existe para (supplier_id, material_id, canon_id)
        UPDATE public.supplier_materials sm_canon
        SET specification = COALESCE(NULLIF(sm_canon.specification, ''), sm_old.specification)
        FROM public.supplier_materials sm_old
        WHERE sm_old.unit_id = v_syn_rec.old_id
          AND sm_canon.supplier_id = sm_old.supplier_id
          AND sm_canon.material_id = sm_old.material_id
          AND sm_canon.unit_id = v_syn_rec.canon_id;

        -- Eliminar filas antiguas que colisionarían con UNIQUE (supplier_id, material_id, unit_id)
        DELETE FROM public.supplier_materials sm_old
        WHERE sm_old.unit_id = v_syn_rec.old_id
          AND EXISTS (
              SELECT 1
              FROM public.supplier_materials sm_canon
              WHERE sm_canon.supplier_id = sm_old.supplier_id
                AND sm_canon.material_id = sm_old.material_id
                AND sm_canon.unit_id = v_syn_rec.canon_id
          );

        UPDATE public.supplier_materials
        SET unit_id = v_syn_rec.canon_id
        WHERE unit_id = v_syn_rec.old_id;

        UPDATE public.quote_request_items
        SET unit_id = v_syn_rec.canon_id,
            unit = v_syn_rec.canon_name
        WHERE unit_id = v_syn_rec.old_id;

        UPDATE public.purchase_order_items
        SET unit_id = v_syn_rec.canon_id,
            unit = v_syn_rec.canon_name
        WHERE unit_id = v_syn_rec.old_id;

        UPDATE public.supplier_quotes
        SET unit_id = v_syn_rec.canon_id
        WHERE unit_id = v_syn_rec.old_id;

        UPDATE public.quote_comparison_items
        SET unit_id = v_syn_rec.canon_id
        WHERE unit_id = v_syn_rec.old_id;

        UPDATE public.service_order_materials
        SET unit_id = v_syn_rec.canon_id,
            unit = v_syn_rec.canon_name
        WHERE unit_id = v_syn_rec.old_id;

        UPDATE public.price_history
        SET unit_id = v_syn_rec.canon_id,
            unit = v_syn_rec.canon_name
        WHERE unit_id = v_syn_rec.old_id;

        UPDATE public.purchase_reminders
        SET unit_id = v_syn_rec.canon_id,
            unit_name = v_syn_rec.canon_name
        WHERE unit_id = v_syn_rec.old_id;
    END LOOP;

    -- D. Normalizar registros donde unit / unit_name tenga abreviaturas en texto o unit_id nulo
    UPDATE public.materials m
    SET unit_id = u.id,
        unit = u.name
    FROM public.units_of_measure u
    WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(m.unit)
      AND (m.unit_id IS NULL OR m.unit IS DISTINCT FROM u.name)
      AND UPPER(TRIM(u.name)) = ANY (v_allowed_units);

    UPDATE public.quote_request_items qri
    SET unit_id = u.id,
        unit = u.name
    FROM public.units_of_measure u
    WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(qri.unit)
      AND (qri.unit_id IS NULL OR qri.unit IS DISTINCT FROM u.name)
      AND UPPER(TRIM(u.name)) = ANY (v_allowed_units);

    UPDATE public.purchase_order_items poi
    SET unit_id = u.id,
        unit = u.name
    FROM public.units_of_measure u
    WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(poi.unit)
      AND (poi.unit_id IS NULL OR poi.unit IS DISTINCT FROM u.name)
      AND UPPER(TRIM(u.name)) = ANY (v_allowed_units);

    UPDATE public.service_order_materials som
    SET unit_id = u.id,
        unit = u.name
    FROM public.units_of_measure u
    WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(som.unit)
      AND (som.unit_id IS NULL OR som.unit IS DISTINCT FROM u.name)
      AND UPPER(TRIM(u.name)) = ANY (v_allowed_units);

    UPDATE public.price_history ph
    SET unit_id = u.id,
        unit = u.name
    FROM public.units_of_measure u
    WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(ph.unit)
      AND (ph.unit_id IS NULL OR ph.unit IS DISTINCT FROM u.name)
      AND UPPER(TRIM(u.name)) = ANY (v_allowed_units);

    UPDATE public.purchase_reminders pr
    SET unit_id = u.id,
        unit_name = u.name
    FROM public.units_of_measure u
    WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(pr.unit_name)
      AND (pr.unit_id IS NULL OR pr.unit_name IS DISTINCT FROM u.name)
      AND UPPER(TRIM(u.name)) = ANY (v_allowed_units);

    -- E. Sincronizar texto unit/unit_name desde unit_id cuando ya existe FK válida (incluye unidades históricas no canónicas como GR)
    UPDATE public.materials m
    SET unit = u.name
    FROM public.units_of_measure u
    WHERE m.unit_id = u.id
      AND m.unit IS DISTINCT FROM u.name;

    UPDATE public.quote_request_items qri
    SET unit = u.name
    FROM public.units_of_measure u
    WHERE qri.unit_id = u.id
      AND qri.unit IS DISTINCT FROM u.name;

    UPDATE public.purchase_order_items poi
    SET unit = u.name
    FROM public.units_of_measure u
    WHERE poi.unit_id = u.id
      AND poi.unit IS DISTINCT FROM u.name;

    UPDATE public.service_order_materials som
    SET unit = u.name
    FROM public.units_of_measure u
    WHERE som.unit_id = u.id
      AND som.unit IS DISTINCT FROM u.name;

    UPDATE public.price_history ph
    SET unit = u.name
    FROM public.units_of_measure u
    WHERE ph.unit_id = u.id
      AND ph.unit IS DISTINCT FROM u.name;

    UPDATE public.purchase_reminders pr
    SET unit_name = u.name
    FROM public.units_of_measure u
    WHERE pr.unit_id = u.id
      AND pr.unit_name IS DISTINCT FROM u.name;

    -- F. Normalizar ítems JSONB en purchase_reminders.items si existen
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'purchase_reminders'
          AND column_name = 'items'
    ) THEN
        UPDATE public.purchase_reminders pr
        SET items = COALESCE((
            SELECT jsonb_agg(
                CASE
                    WHEN elem ? 'unit_name' AND public.canonical_unit_name(elem->>'unit_name') = ANY (v_allowed_units)
                    THEN jsonb_set(
                        CASE
                            WHEN EXISTS (
                                SELECT 1 FROM public.units_of_measure u
                                WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(elem->>'unit_name')
                            ) THEN jsonb_set(
                                elem,
                                '{unit_id}',
                                to_jsonb((
                                    SELECT u.id::text
                                    FROM public.units_of_measure u
                                    WHERE UPPER(TRIM(u.name)) = public.canonical_unit_name(elem->>'unit_name')
                                    LIMIT 1
                                )),
                                true
                            )
                            ELSE elem
                        END,
                        '{unit_name}',
                        to_jsonb(public.canonical_unit_name(elem->>'unit_name')),
                        true
                    )
                    ELSE elem
                END
            )
            FROM jsonb_array_elements(pr.items) AS elem
        ), '[]'::jsonb)
        WHERE jsonb_typeof(pr.items) = 'array'
          AND jsonb_array_length(pr.items) > 0;
    END IF;

    -- G. Eliminar de units_of_measure las filas sinónimas obsoletas ya migradas (solo si no quedan referencias FK)
    DELETE FROM public.units_of_measure old_u
    WHERE UPPER(TRIM(old_u.name)) <> ALL (v_allowed_units)
      AND public.canonical_unit_name(old_u.name) = ANY (v_allowed_units)
      AND NOT EXISTS (SELECT 1 FROM public.materials m WHERE m.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_materials sm WHERE sm.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.quote_request_items qri WHERE qri.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.purchase_order_items poi WHERE poi.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_quotes sq WHERE sq.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.quote_comparison_items qci WHERE qci.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.service_order_materials som WHERE som.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.price_history ph WHERE ph.unit_id = old_u.id)
      AND NOT EXISTS (SELECT 1 FROM public.purchase_reminders pr WHERE pr.unit_id = old_u.id);
END $$;

-- H. Función compartida + triggers para mantener unit_id (FK) y unit/unit_name sincronizados
CREATE OR REPLACE FUNCTION public.resolve_unit_reference(
    p_old_unit_id UUID,
    p_new_unit_id UUID,
    p_old_unit_text TEXT,
    p_new_unit_text TEXT,
    p_is_update BOOLEAN
)
RETURNS TABLE (
    resolved_unit_id UUID,
    resolved_unit_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_canon_name TEXT;
    v_found_id UUID;
    v_found_name TEXT;
    v_prefer_text BOOLEAN := false;
BEGIN
    -- Si en un UPDATE solo cambió el texto (legacy) sin cambiar unit_id, resolvemos desde el texto
    IF p_is_update
       AND p_new_unit_id IS NOT DISTINCT FROM p_old_unit_id
       AND p_new_unit_text IS DISTINCT FROM p_old_unit_text
       AND NULLIF(TRIM(COALESCE(p_new_unit_text, '')), '') IS NOT NULL THEN
        v_prefer_text := true;
    END IF;

    IF NOT v_prefer_text AND p_new_unit_id IS NOT NULL THEN
        SELECT u.id, u.name
        INTO v_found_id, v_found_name
        FROM public.units_of_measure u
        WHERE u.id = p_new_unit_id
        LIMIT 1;

        IF v_found_id IS NOT NULL THEN
            resolved_unit_id := v_found_id;
            resolved_unit_name := v_found_name;
            RETURN NEXT;
            RETURN;
        END IF;
    END IF;

    v_canon_name := public.canonical_unit_name(p_new_unit_text);
    IF v_canon_name IS NOT NULL THEN
        SELECT u.id, u.name
        INTO v_found_id, v_found_name
        FROM public.units_of_measure u
        WHERE UPPER(TRIM(u.name)) = v_canon_name
        ORDER BY u.is_active DESC, u.created_at ASC NULLS LAST
        LIMIT 1;

        resolved_unit_id := COALESCE(v_found_id, p_new_unit_id);
        resolved_unit_name := COALESCE(v_found_name, v_canon_name);
        RETURN NEXT;
        RETURN;
    END IF;

    resolved_unit_id := p_new_unit_id;
    resolved_unit_name := NULLIF(UPPER(TRIM(COALESCE(p_new_unit_text, ''))), '');
    RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_sync_unit_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_old_id UUID := CASE WHEN TG_OP = 'UPDATE' THEN OLD.unit_id ELSE NULL END;
    v_old_text TEXT := CASE WHEN TG_OP = 'UPDATE' THEN OLD.unit ELSE NULL END;
    v_res RECORD;
BEGIN
    SELECT resolved_unit_id, resolved_unit_name
    INTO v_res
    FROM public.resolve_unit_reference(
        v_old_id,
        NEW.unit_id,
        v_old_text,
        NEW.unit,
        TG_OP = 'UPDATE'
    );

    NEW.unit_id := v_res.resolved_unit_id;
    NEW.unit := COALESCE(v_res.resolved_unit_name, NEW.unit);
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_sync_purchase_reminder_unit_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_old_id UUID := CASE WHEN TG_OP = 'UPDATE' THEN OLD.unit_id ELSE NULL END;
    v_old_text TEXT := CASE WHEN TG_OP = 'UPDATE' THEN OLD.unit_name ELSE NULL END;
    v_res RECORD;
BEGIN
    SELECT resolved_unit_id, resolved_unit_name
    INTO v_res
    FROM public.resolve_unit_reference(
        v_old_id,
        NEW.unit_id,
        v_old_text,
        NEW.unit_name,
        TG_OP = 'UPDATE'
    );

    NEW.unit_id := v_res.resolved_unit_id;
    NEW.unit_name := COALESCE(v_res.resolved_unit_name, NEW.unit_name);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_materials_unit_columns ON public.materials;
CREATE TRIGGER sync_materials_unit_columns
BEFORE INSERT OR UPDATE ON public.materials
FOR EACH ROW EXECUTE FUNCTION public.trg_sync_unit_columns();

DROP TRIGGER IF EXISTS sync_quote_request_items_unit_columns ON public.quote_request_items;
CREATE TRIGGER sync_quote_request_items_unit_columns
BEFORE INSERT OR UPDATE ON public.quote_request_items
FOR EACH ROW EXECUTE FUNCTION public.trg_sync_unit_columns();

DROP TRIGGER IF EXISTS sync_purchase_order_items_unit_columns ON public.purchase_order_items;
CREATE TRIGGER sync_purchase_order_items_unit_columns
BEFORE INSERT OR UPDATE ON public.purchase_order_items
FOR EACH ROW EXECUTE FUNCTION public.trg_sync_unit_columns();

DROP TRIGGER IF EXISTS sync_service_order_materials_unit_columns ON public.service_order_materials;
CREATE TRIGGER sync_service_order_materials_unit_columns
BEFORE INSERT OR UPDATE ON public.service_order_materials
FOR EACH ROW EXECUTE FUNCTION public.trg_sync_unit_columns();

DROP TRIGGER IF EXISTS sync_price_history_unit_columns ON public.price_history;
CREATE TRIGGER sync_price_history_unit_columns
BEFORE INSERT OR UPDATE ON public.price_history
FOR EACH ROW EXECUTE FUNCTION public.trg_sync_unit_columns();

DROP TRIGGER IF EXISTS sync_purchase_reminders_unit_columns ON public.purchase_reminders;
CREATE TRIGGER sync_purchase_reminders_unit_columns
BEFORE INSERT OR UPDATE ON public.purchase_reminders
FOR EACH ROW EXECUTE FUNCTION public.trg_sync_purchase_reminder_unit_columns();
