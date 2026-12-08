// src/integrations/supabase/services/materialService.ts

import { supabase } from '../client';
import { showError } from '@/utils/toast';
import { Material } from '../types';
import { logAudit } from './auditLogService';

const ACTIVE_MASTER_FILTER = 'is_master.eq.true,status.eq.pending';

const MaterialService = {
  getAll: async (): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .in('status', ['active', 'pending'])
      .or(ACTIVE_MASTER_FILTER)
      .order('created_at', { ascending: true })
      .limit(10000); // Override PostgREST's default 1000-row cap

    if (error) {
      console.error('[MaterialService.getAll] Error:', error);
      showError('Error al cargar materiales.');
      return [];
    }
    return data;
  },

  getAllWithoutFilters: async (): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .in('status', ['active', 'archived'])
      .order('created_at', { ascending: true })
      .limit(10000);

    if (error) {
      console.error('[MaterialService.getAllWithoutFilters] Error:', error);
      showError('Error al cargar todos los materiales.');
      return [];
    }
    return data || [];
  },

  getAllSystemMaterials: async (): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .order('name', { ascending: true })
      .limit(10000);

    if (error) {
      console.error('[MaterialService.getAllSystemMaterials] Error:', error);
      return [];
    }
    return data || [];
  },

  create: async (materialData: Omit<Material, 'id' | 'created_at' | 'updated_at'>): Promise<Material | null> => {
    const payload = {
      ...materialData,
      name: materialData.name.toUpperCase(), // Convert name to uppercase
    };

    const { data: newMaterial, error } = await supabase
      .from('materials')
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error('[MaterialService.create] Error:', error);
      showError('Error al crear el material.');
      return null;
    }

    // --- AUDIT LOG ---
    logAudit('CREATE_MATERIAL', { 
      table: 'materials',
      record_id: newMaterial.id, 
      description: `Creación de material ${newMaterial.name} (${newMaterial.code})`,
      name: newMaterial.name, 
      code: newMaterial.code 
    });
    // -----------------
    
    return newMaterial;
  },

  update: async (id: string, updates: Partial<Omit<Material, 'id' | 'created_at' | 'updated_at'>>): Promise<Material | null> => {
    const payload = { 
      ...updates,
      updated_at: new Date().toISOString()
    };
    if (payload.name) {
      payload.name = payload.name.toUpperCase(); // Convert name to uppercase
    }

    const { data: updatedMaterial, error } = await supabase
      .from('materials')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[MaterialService.update] Error:', error);
      showError('Error al actualizar el material.');
      return null;
    }

    // --- AUDIT LOG ---
    logAudit('UPDATE_MATERIAL', { 
      table: 'materials',
      record_id: id, 
      description: 'Actualización de material',
      updates: updates 
    });
    // -----------------
    
    return updatedMaterial;
  },

  delete: async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('materials')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[MaterialService.delete] Error:', error);
      showError('Error al eliminar el material.');
      return false;
    }

    // --- AUDIT LOG ---
    logAudit('DELETE_MATERIAL', { 
      table: 'materials',
      record_id: id,
      description: 'Eliminación de material'
    });
    // -----------------
    
    return true;
  },

  search: async (query: string): Promise<Material[]> => {
    // Si la consulta está vacía, devuelve todos los materiales como sugerencias
    if (!query.trim()) {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .in('status', ['active', 'pending'])
        .order('name', { ascending: true })
        .limit(10000);

      if (error) {
        console.error('[MaterialService.search] Error fetching default materials:', error);
        return [];
      }
      return data;
    }

    // Usamos el RPC custom que maneja tanto name, code como coincidencias parciales dentro del array search_aliases
    const { data, error } = await supabase.rpc('search_materials_by_substring', { search_query: query });

    if (error) {
      console.error('[MaterialService.search] Error calling search RPC:', error);
      return [];
    }

    return (data as Material[]) || [];
  },

  searchWithCategories: async (query: string): Promise<any[]> => {
    const cleanQuery = query.replace(/^Categoría:\s*/i, '').trim();
    if (!cleanQuery) {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .in('status', ['active', 'pending'])
        .order('name', { ascending: true })
        .limit(10000);

      if (error) {
        console.error('[MaterialService.searchWithCategories] Error fetching default materials:', error);
        return [];
      }
      return data;
    }

    // 1. Fetch matching categories
    const { data: categories, error: catError } = await supabase
      .from('material_categories')
      .select('id, name')
      .ilike('name', `%${cleanQuery}%`)
      .limit(5);

    const categoryResults = (categories || []).map(cat => ({
      id: `category:${cat.name}`,
      name: `Categoría: ${cat.name}`,
      code: 'Categoría de Materiales',
      category: cat.name,
      isCategory: true
    }));

    // 2. Fetch matching supplier rubros
    let rubroResults: any[] = [];
    try {
      const { data: suppliersWithRubros } = await supabase
        .from('suppliers')
        .select('rubros')
        .not('rubros', 'is', null)
        .ilike('rubros', `%${cleanQuery}%`)
        .limit(50);

      if (suppliersWithRubros) {
        const uniqueRubros = new Set<string>();
        suppliersWithRubros.forEach(s => {
          if (s.rubros) {
            s.rubros.split(',').forEach(tag => {
              const trimmed = tag.trim();
              if (trimmed.toLowerCase().includes(cleanQuery.toLowerCase())) {
                uniqueRubros.add(trimmed);
              }
            });
          }
        });
        
        rubroResults = Array.from(uniqueRubros).slice(0, 5).map(rubro => ({
          id: `rubro:${rubro}`,
          name: `Rubro: ${rubro}`,
          code: 'Rubro General',
          rubro: rubro,
          isRubro: true
        }));
      }
    } catch (e) {
      console.error('Error fetching rubros suggestions:', e);
    }

    // 3. Fetch matching materials using RPC
    const { data, error } = await supabase.rpc('search_materials_by_substring', { search_query: cleanQuery });

    if (error) {
      console.error('[MaterialService.searchWithCategories] Error calling search RPC:', error);
      return [...categoryResults, ...rubroResults];
    }

    const materialResults = (data as Material[]) || [];
    return [...categoryResults, ...rubroResults, ...materialResults];
  },

  mergeMaterials: async (targetId: string, sourceIds: string[]): Promise<boolean> => {
    const { error } = await supabase.rpc('merge_materials_unified', {
      p_target_material_id: targetId,
      p_source_material_ids: sourceIds,
    });

    if (error) {
      console.error('[MaterialService.mergeMaterials] Error:', error);
      showError('Error al fusionar materiales.');
      return false;
    }

    // --- AUDIT LOG ---
    logAudit('MERGE_MATERIALS', {
      table: 'materials',
      record_id: targetId,
      description: `Fusión de ${sourceIds.length} materiales hacia el principal`,
      source_ids: sourceIds
    });
    // -----------------
    
    return true;
  },

  getByName: async (name: string): Promise<Material | null> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('name', name.toUpperCase())
      .maybeSingle();

    if (error) {
      console.error('[MaterialService.getByName] Error:', error);
      return null;
    }
    return data;
  },

  getPaginated: async (
    page: number,
    pageSize: number,
    searchTerm: string = '',
    category: string = 'all',
    masterFilter: 'all' | 'master' | 'non-master' = 'all'
  ) => {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from('materials')
      .select('*', { count: 'exact' })
      .in('status', ['active', 'pending']);

    // Aplicar filtro de Patrón de Oro
    if (masterFilter === 'master') {
      query = query.eq('is_master', true);
    } else if (masterFilter === 'non-master') {
      query = query.or('is_master.eq.false,is_master.is.null');
    }

    // Aplicar filtro de búsqueda
    if (searchTerm) {
      const normalizedSearchTerm = searchTerm.replace(/\*/g, 'x');
      const searchPattern = `%${normalizedSearchTerm}%`;
      const cleanTerm = normalizedSearchTerm.toUpperCase().trim().replace(/"/g, '\\"');
      
      let altPattern = searchPattern;
      let altCleanTerm = cleanTerm;
      if (normalizedSearchTerm.toLowerCase().includes('x')) {
        const altSearchTerm = normalizedSearchTerm.replace(/x/gi, '*');
        altPattern = `%${altSearchTerm}%`;
        altCleanTerm = altSearchTerm.toUpperCase().trim().replace(/"/g, '\\"');
      }

      query = query.or(`name.ilike.${searchPattern},code.ilike.${searchPattern},search_aliases.cs.{"${cleanTerm}"},name.ilike.${altPattern},code.ilike.${altPattern},search_aliases.cs.{"${altCleanTerm}"}`);
    } else {
      // Ocultar hijos (base_material_id no nulo) del nivel raíz si no hay búsqueda activa y no se filtra por "no maestros".
      // Si se filtra por "non-master", debemos mostrarlos porque no hay padres mostrándose que los agrupen.
      if (masterFilter !== 'non-master') {
        query = query.is('base_material_id', null);
      }
    }

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    const { data, count, error } = await query
      .range(from, to)
      .order('name', { ascending: true }); // Orden alfabético

    if (error) {
      console.error('[MaterialService.getPaginated] Error:', error);
      throw error;
    }
    
    return { data: data as Material[], totalCount: count || 0 };
  },

  getChildren: async (parentId: string): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('base_material_id', parentId)
      .in('status', ['active', 'pending'])
      .order('name', { ascending: true });

    if (error) {
      console.error('[MaterialService.getChildren] Error:', error);
      showError('Error al cargar materiales hijos.');
      return [];
    }
    return data || [];
  },

  getRecentMaterials: async (): Promise<Material[]> => {
    try {
      // 1. Obtener los últimos 15 materiales creados
      const { data: createdData, error: createdError } = await supabase
        .from('materials')
        .select('*')
        .in('status', ['active', 'pending'])
        .or(ACTIVE_MASTER_FILTER)
        .order('created_at', { ascending: false })
        .limit(15);

      if (createdError) throw createdError;

      // 2. Obtener los últimos materiales usados en órdenes de compra (items)
      const { data: usedPOData, error: usedPOError } = await supabase
        .from('purchase_order_items')
        .select('material_id')
        .order('created_at', { ascending: false })
        .limit(40);

      // 3. Obtener los últimos materiales usados en órdenes de servicio
      const { data: usedSOData, error: usedSOError } = await supabase
        .from('service_order_materials')
        .select('material_id')
        .order('created_at', { ascending: false })
        .limit(40);

      const usedIds = new Set<string>();
      if (!usedPOError && usedPOData) {
        usedPOData.forEach(item => {
          if (item.material_id) usedIds.add(item.material_id);
        });
      }
      if (!usedSOError && usedSOData) {
        usedSOData.forEach(item => {
          if (item.material_id) usedIds.add(item.material_id);
        });
      }

      let usedMaterials: Material[] = [];
      if (usedIds.size > 0) {
        const { data: fetchedUsed, error: fetchUsedError } = await supabase
          .from('materials')
          .select('*')
          .in('status', ['active', 'pending'])
          .or(ACTIVE_MASTER_FILTER)
          .in('id', Array.from(usedIds).slice(0, 15));

        if (!fetchUsedError && fetchedUsed) {
          usedMaterials = fetchedUsed;
        }
      }

      // Combinar: primero los usados recientemente, luego los creados recientemente
      const merged = [...usedMaterials, ...(createdData || [])];
      
      // De-duplicar por id
      const seen = new Set<string>();
      const result: Material[] = [];
      for (const item of merged) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          result.push(item);
        }
      }

      return result.slice(0, 12);
    } catch (e) {
      console.error('[MaterialService.getRecentMaterials] Error:', e);
      // Fallback a los creados recientemente
      const { data } = await supabase
        .from('materials')
        .select('*')
        .in('status', ['active', 'pending'])
        .or(ACTIVE_MASTER_FILTER)
        .order('created_at', { ascending: false })
        .limit(10);
      return data || [];
    }
  },

  getPendingMaterials: async (): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[MaterialService.getPendingMaterials] Error:', error);
      showError('Error al cargar materiales pendientes de aprobación.');
      return [];
    }
    return data || [];
  },

  searchMaterialsForTrends: async (searchTerm: string, category: string): Promise<Material[]> => {
    let queryBuilder = supabase
      .from('materials')
      .select('*')
      .in('status', ['active', 'archived']);
      
    if (category && category !== 'Todas') {
      queryBuilder = queryBuilder.eq('category', category);
    }
    
    if (searchTerm.trim()) {
      const searchPattern = `%${searchTerm.trim()}%`;
      queryBuilder = queryBuilder.ilike('name', searchPattern);
    }
    
    const { data, error } = await queryBuilder
      .order('name', { ascending: true })
      .limit(100);
      
    if (error) {
      console.error('[MaterialService.searchMaterialsForTrends] Error:', error);
      return [];
    }
    return data || [];
  },

  getChildCounts: async (): Promise<Record<string, number>> => {
    const { data, error } = await supabase
      .from('materials')
      .select('base_material_id')
      .not('base_material_id', 'is', null)
      .limit(10000);
    if (error) throw error;
    const countMap: Record<string, number> = {};
    (data || []).forEach((r) => {
      if (r.base_material_id) {
        countMap[r.base_material_id] = (countMap[r.base_material_id] || 0) + 1;
      }
    });
    return countMap;
  },

  getActiveParentsByIds: async (parentIds: string[]): Promise<Material[]> => {
    if (parentIds.length === 0) return [];
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .in('id', parentIds)
      .eq('status', 'active')
      .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  searchActiveMaterialsByTerm: async (term: string, limit = 10): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('status', 'active')
      .or(`name.ilike.%${term}%,code.ilike.%${term}%`)
      .order('name', { ascending: true })
      .limit(limit);
    if (error) throw error;
    return data || [];
  },

  getChildrenByParentId: async (parentId: string): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('base_material_id', parentId)
      .in('status', ['active', 'archived'])
      .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  getById: async (id: string): Promise<Material | null> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data || null;
  },

  searchAvailableForGroup: async (parentId: string, term: string): Promise<Material[]> => {
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('status', 'active')
      .neq('id', parentId)
      .neq('is_master', true)
      .or(`name.ilike.%${term}%,code.ilike.%${term}%`)
      .limit(10);
    if (error) throw error;
    return (data || []).filter((m) => m.base_material_id !== parentId);
  },

  getNameById: async (id: string): Promise<string | null> => {
    const { data, error } = await supabase
      .from('materials')
      .select('name')
      .eq('id', id)
      .single();
    if (error) return null;
    return data?.name || null;
  },
};

export const {
  getAll: getAllMaterials,
  getAllWithoutFilters: getAllMaterialsWithoutFilters,
  getAllSystemMaterials: getAllSystemMaterials,
  create: createMaterial,
  update: updateMaterial,
  delete: deleteMaterial,
  search: searchMaterials,
  searchWithCategories: searchMaterialsAndCategories,
  mergeMaterials,
  getByName: getMaterialByName,
  getPaginated: getPaginatedMaterials,
  getRecentMaterials,
  getChildren: getMaterialChildren,
  getPendingMaterials,
  searchMaterialsForTrends,
} = MaterialService;

export default MaterialService;