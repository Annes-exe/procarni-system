-- Migration: Reemplazar políticas RLS con auth.role() = 'authenticated' por TO authenticated
-- Aplica de forma idempotente sobre entornos ya migrados (locations, ignored_material_matches, supplier_branches).

DO $$
BEGIN
    -- 1. public.locations
    IF to_regclass('public.locations') IS NOT NULL THEN
        DROP POLICY IF EXISTS "locations_select_policy" ON public.locations;
        DROP POLICY IF EXISTS "locations_insert_policy" ON public.locations;
        DROP POLICY IF EXISTS "locations_update_policy" ON public.locations;
        DROP POLICY IF EXISTS "locations_delete_policy" ON public.locations;

        CREATE POLICY "locations_select_policy"
            ON public.locations FOR SELECT
            TO authenticated
            USING (true);

        CREATE POLICY "locations_insert_policy"
            ON public.locations FOR INSERT
            TO authenticated
            WITH CHECK (true);

        CREATE POLICY "locations_update_policy"
            ON public.locations FOR UPDATE
            TO authenticated
            USING (true)
            WITH CHECK (true);

        CREATE POLICY "locations_delete_policy"
            ON public.locations FOR DELETE
            TO authenticated
            USING (true);
    END IF;

    -- 2. public.ignored_material_matches
    IF to_regclass('public.ignored_material_matches') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Enable all for authenticated users on ignored_material_matches" ON public.ignored_material_matches;

        CREATE POLICY "Enable all for authenticated users on ignored_material_matches"
            ON public.ignored_material_matches FOR ALL
            TO authenticated
            USING (true)
            WITH CHECK (true);
    END IF;

    -- 3. public.supplier_branches
    IF to_regclass('public.supplier_branches') IS NOT NULL THEN
        DROP POLICY IF EXISTS "supplier_branches_select_policy" ON public.supplier_branches;
        DROP POLICY IF EXISTS "supplier_branches_insert_policy" ON public.supplier_branches;
        DROP POLICY IF EXISTS "supplier_branches_update_policy" ON public.supplier_branches;
        DROP POLICY IF EXISTS "supplier_branches_delete_policy" ON public.supplier_branches;

        CREATE POLICY "supplier_branches_select_policy"
            ON public.supplier_branches FOR SELECT
            TO authenticated
            USING (true);

        CREATE POLICY "supplier_branches_insert_policy"
            ON public.supplier_branches FOR INSERT
            TO authenticated
            WITH CHECK (true);

        CREATE POLICY "supplier_branches_update_policy"
            ON public.supplier_branches FOR UPDATE
            TO authenticated
            USING (true)
            WITH CHECK (true);

        CREATE POLICY "supplier_branches_delete_policy"
            ON public.supplier_branches FOR DELETE
            TO authenticated
            USING (true);
    END IF;
END $$;
