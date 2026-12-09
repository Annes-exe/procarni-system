// src/integrations/supabase/services/unitService.ts

import { supabase } from '../client';
import { showError } from '@/utils/toast';

export interface UnitOfMeasure {
    id: string;
    name: string;
    is_active?: boolean;
    user_id?: string | null;
    created_at?: string | null;
}

const UNIT_SYNONYM_TO_CANONICAL: Record<string, string> = {
    KG: 'KILO',
    'KG.': 'KILO',
    KGS: 'KILO',
    KL: 'KILO',
    KLS: 'KILO',
    KILO: 'KILO',
    KILOS: 'KILO',
    KILOGRAMO: 'KILO',
    KILOGRAMOS: 'KILO',
    LT: 'LITRO',
    'LT.': 'LITRO',
    LTS: 'LITRO',
    L: 'LITRO',
    LITRO: 'LITRO',
    LITROS: 'LITRO',
    MT: 'METRO',
    'MT.': 'METRO',
    MTS: 'METRO',
    'MTS.': 'METRO',
    M: 'METRO',
    METRO: 'METRO',
    METROS: 'METRO',
    UND: 'UNIDAD',
    'UND.': 'UNIDAD',
    UNDS: 'UNIDAD',
    UNID: 'UNIDAD',
    UNIDS: 'UNIDAD',
    UN: 'UNIDAD',
    U: 'UNIDAD',
    UNIDAD: 'UNIDAD',
    UNIDADES: 'UNIDAD',
    PZA: 'UNIDAD',
    PIEZA: 'UNIDAD',
    PIEZAS: 'UNIDAD',
    CAJA: 'CAJA',
    CAJAS: 'CAJA',
    CJ: 'CAJA',
    CJA: 'CAJA',
    CJAS: 'CAJA',
    PAILA: 'PAILA',
    PAILAS: 'PAILA',
    PAR: 'PAR',
    PARES: 'PAR',
    SACO: 'SACO',
    SACOS: 'SACO',
    TAMBOR: 'TAMBOR',
    TAMBORES: 'TAMBOR',
    TMB: 'TAMBOR',
    BULTO: 'BULTO',
    BULTOS: 'BULTO',
    BTO: 'BULTO',
    BTOS: 'BULTO',
};

export const canonicalUnitName = (name: string | null | undefined): string => {
    const normalized = (name || '').trim().toUpperCase();
    if (!normalized) return '';
    return UNIT_SYNONYM_TO_CANONICAL[normalized] || normalized;
};

export const findUnitByCanonicalName = <T extends { name: string }>(
    unitsList: T[],
    targetName: string
): T | undefined => {
    const targetCanonical = canonicalUnitName(targetName);
    if (!targetCanonical) return undefined;
    return unitsList.find((u) => canonicalUnitName(u.name) === targetCanonical);
};

const CATEGORY_ALLOWED_CANONICAL_UNITS: Record<string, string[]> = {
    SECA: ['KILO', 'LITRO'],
    FRESCA: ['KILO'],
    EMPAQUE: ['METRO', 'CAJA', 'BULTO', 'UNIDAD'],
};

const EMPAQUE_TRIPA_ALLOWED_UNITS = ['METRO', 'CAJA'];
const EMPAQUE_BOLSA_ALLOWED_UNITS = ['BULTO', 'UNIDAD'];

const CATEGORY_UNIT_ERROR_MESSAGES: Record<string, string> = {
    SECA: 'Para la categoría SECA, las unidades permitidas son: KILO, LITRO',
    FRESCA: 'Para la categoría FRESCA, la única unidad permitida es: KILO',
    EMPAQUE: 'Para la categoría EMPAQUE, las unidades permitidas son: METRO, CAJA, BULTO, UNIDAD',
};

const getEmpaqueSubtypeRule = (
    materialName?: string | null
): { allowed: string[]; errorMessage: string } => {
    const nameUpper = (materialName || '').trim().toUpperCase();
    if (nameUpper.startsWith('TRIPA')) {
        return {
            allowed: EMPAQUE_TRIPA_ALLOWED_UNITS,
            errorMessage: 'Para TRIPAS (EMPAQUE), las unidades permitidas son: METRO, CAJA',
        };
    }
    if (nameUpper.startsWith('BOLSA')) {
        return {
            allowed: EMPAQUE_BOLSA_ALLOWED_UNITS,
            errorMessage: 'Para BOLSAS (EMPAQUE), las unidades permitidas son: BULTO, UNIDAD',
        };
    }
    return {
        allowed: CATEGORY_ALLOWED_CANONICAL_UNITS.EMPAQUE,
        errorMessage: CATEGORY_UNIT_ERROR_MESSAGES.EMPAQUE,
    };
};

export const filterUnitsForMaterialCategory = <T extends { name: string }>(
    categoryName: string | null | undefined,
    unitsList: T[],
    materialName?: string | null
): T[] => {
    if (!categoryName) return unitsList;
    const catUpper = categoryName.toUpperCase();
    if (catUpper === 'EMPAQUE') {
        const { allowed } = getEmpaqueSubtypeRule(materialName);
        return unitsList.filter((u) => allowed.includes(canonicalUnitName(u.name)));
    }
    const allowed = CATEGORY_ALLOWED_CANONICAL_UNITS[catUpper];
    if (!allowed) return unitsList;
    return unitsList.filter((u) => allowed.includes(canonicalUnitName(u.name)));
};

export const isUnitAllowedForMaterialCategory = (
    categoryName: string | null | undefined,
    unitName: string | null | undefined,
    materialName?: string | null
): { valid: boolean; errorMessage?: string } => {
    if (!categoryName || !unitName) return { valid: true };
    const catUpper = categoryName.toUpperCase();
    if (catUpper === 'EMPAQUE') {
        const { allowed, errorMessage } = getEmpaqueSubtypeRule(materialName);
        if (allowed.includes(canonicalUnitName(unitName))) return { valid: true };
        return { valid: false, errorMessage };
    }
    const allowed = CATEGORY_ALLOWED_CANONICAL_UNITS[catUpper];
    if (!allowed) return { valid: true };
    if (allowed.includes(canonicalUnitName(unitName))) return { valid: true };
    return {
        valid: false,
        errorMessage: CATEGORY_UNIT_ERROR_MESSAGES[catUpper],
    };
};

const UnitService = {
    getAll: async (includeInactive?: unknown): Promise<UnitOfMeasure[]> => {
        const showInactive = includeInactive === true;
        let query = supabase
            .from('units_of_measure')
            .select('*')
            .order('name', { ascending: true });

        if (!showInactive) {
            query = query.eq('is_active', true);
        }

        const { data, error } = await query;

        if (error) {
            console.error('[UnitService.getAll] Error:', error);
            showError('Error al cargar unidades de medida.');
            return [];
        }
        return data || [];
    },

    create: async (name: string, userId?: string): Promise<UnitOfMeasure | null> => {
        const payload = {
            name: name.toUpperCase(),
            is_active: true,
            user_id: userId,
        };

        const { data: newUnit, error } = await supabase
            .from('units_of_measure')
            .insert(payload)
            .select()
            .single();

        if (error) {
            console.error('[UnitService.create] Error:', error);
            if (error.code === '23505') {
                showError('La unidad de medida ya existe.');
            } else {
                showError('Error al crear la unidad de medida.');
            }
            return null;
        }

        return newUnit;
    },

    delete: async (id: string): Promise<boolean> => {
        try {
            // 1. Get the unit name
            const { data: unit, error: fetchError } = await supabase
                .from('units_of_measure')
                .select('name')
                .eq('id', id)
                .single();

            if (fetchError || !unit) {
                console.error('[UnitService.delete] Fetch error:', fetchError);
                showError('Error al encontrar la unidad de medida.');
                return false;
            }

            // 2. Check if any material is using this unit
            const { count, error: countError } = await supabase
                .from('materials')
                .select('*', { count: 'exact', head: true })
                .eq('unit', unit.name);

            if (countError) {
                console.error('[UnitService.delete] Count error:', countError);
                showError('Error al verificar el uso de la unidad.');
                return false;
            }

            if (count && count > 0) {
                showError(`No se puede eliminar: hay ${count} materiales usando esta unidad.`);
                return false;
            }

            // 3. Delete the unit
            const { error: deleteError } = await supabase
                .from('units_of_measure')
                .delete()
                .eq('id', id);

            if (deleteError) {
                console.error('[UnitService.delete] Delete error:', deleteError);
                showError('Error al eliminar la unidad de medida.');
                return false;
            }

            return true;
        } catch (err) {
            console.error('[UnitService.delete] Unexpected error:', err);
            return false;
        }
    },

    toggleActive: async (id: string, isActive: boolean): Promise<boolean> => {
        const { error } = await supabase
            .from('units_of_measure')
            .update({ is_active: isActive })
            .eq('id', id);

        if (error) {
            console.error('[UnitService.toggleActive] Error:', error);
            showError('Error al actualizar el estado de la unidad de medida.');
            return false;
        }

        return true;
    },
};

export const {
    getAll: getAllUnits,
    create: createUnit,
    delete: deleteUnit,
    toggleActive: toggleUnitActive,
} = UnitService;

export default UnitService;
