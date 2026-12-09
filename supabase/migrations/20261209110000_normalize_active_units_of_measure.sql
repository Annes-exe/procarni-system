-- Migration: Normalizar unidades de medida activas (10 unidades permitidas)
-- Agrega is_active a units_of_measure para ocultar unidades en desuso sin romper claves foráneas históricas.

ALTER TABLE public.units_of_measure
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_units_of_measure_is_active
ON public.units_of_measure (is_active, name);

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
BEGIN
    -- 1. Asegurar que existan las 10 unidades permitidas
    FOREACH v_unit_name IN ARRAY v_allowed_units
    LOOP
        IF NOT EXISTS (
            SELECT 1
            FROM public.units_of_measure
            WHERE UPPER(TRIM(name)) = v_unit_name
        ) THEN
            INSERT INTO public.units_of_measure (name, is_active)
            VALUES (v_unit_name, true);
        END IF;
    END LOOP;

    -- 2. Activar únicamente las 10 unidades permitidas y desactivar el resto
    UPDATE public.units_of_measure
    SET is_active = (UPPER(TRIM(name)) = ANY (v_allowed_units));
END $$;
