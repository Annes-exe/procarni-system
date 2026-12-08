-- Migration: Agregar restricción UNIQUE (supplier_id, material_id) en public.supplier_materials
-- Deduplica registros existentes de forma segura antes de crear la restricción.

DO $$
BEGIN
    -- 1. Eliminar posibles duplicados conservando la fila con más metadatos / más reciente
    WITH ranked_rows AS (
        SELECT
            id,
            ROW_NUMBER() OVER (
                PARTITION BY supplier_id, material_id
                ORDER BY
                    (specification IS NOT NULL AND specification <> '') DESC,
                    (unit_id IS NOT NULL) DESC,
                    updated_at DESC NULLS LAST,
                    created_at DESC NULLS LAST,
                    id DESC
            ) AS rn
        FROM public.supplier_materials
        WHERE supplier_id IS NOT NULL
          AND material_id IS NOT NULL
    )
    DELETE FROM public.supplier_materials sm
    USING ranked_rows rr
    WHERE sm.id = rr.id
      AND rr.rn > 1;

    -- 2. Agregar restricción UNIQUE si no existe ninguna sobre (supplier_id, material_id)
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_namespace n ON t.relnamespace = n.oid
        WHERE n.nspname = 'public'
          AND t.relname = 'supplier_materials'
          AND c.contype IN ('u', 'p')
          AND c.conname = 'uq_supplier_materials_supplier_material'
    ) AND NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'supplier_materials'
          AND indexdef ILIKE '%UNIQUE%'
          AND indexdef ILIKE '%supplier_id%'
          AND indexdef ILIKE '%material_id%'
    ) THEN
        ALTER TABLE public.supplier_materials
        ADD CONSTRAINT uq_supplier_materials_supplier_material UNIQUE (supplier_id, material_id);
    END IF;
END $$;
