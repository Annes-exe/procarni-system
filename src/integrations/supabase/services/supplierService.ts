// src/integrations/supabase/services/supplierService.ts

import { supabase } from '../client';
import { showError } from '@/utils/toast';
import { Supplier } from '../types';
import { SupplierMaterialPayload } from '../types';
import { logAudit } from './auditLogService';
import { bulkArchiveQuoteRequestsBySupplier } from './quoteRequestService'; // Import bulk archive QR
import { purchaseOrderService } from '@/services/purchaseOrderService'; // Import new service

const SupplierService = {
  getAll: async (): Promise<Supplier[]> => {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(10000); // Override default 1000 cap

    if (error) {
      console.error('[SupplierService.getAll] Error:', error);
      showError('Error al cargar proveedores.');
      return [];
    }
    return data;
  },

  create: async (
    supplierData: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>,
    materials: SupplierMaterialPayload[],
  ): Promise<Supplier | null> => {
    if (!supplierData.phone || !supplierData.phone.trim()) {
      showError('El teléfono principal es obligatorio al crear un proveedor.');
      return null;
    }
    let finalUserId = supplierData.user_id && String(supplierData.user_id).trim() !== '' 
      ? supplierData.user_id 
      : null;

    if (!finalUserId) {
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user?.id) {
        finalUserId = authData.user.id;
      }
    }

    const validTerms = ['Contado', 'Crédito', 'Otro'];
    let normalizedTerms = supplierData.payment_terms;
    if (!validTerms.includes(normalizedTerms)) {
      if (normalizedTerms?.includes('días') || normalizedTerms === 'Crédito') {
        normalizedTerms = 'Crédito';
      } else if (normalizedTerms === 'Personalizado' || normalizedTerms === 'Otro') {
        normalizedTerms = 'Otro';
      } else {
        normalizedTerms = 'Contado';
      }
    }

    let finalRif = supplierData.rif?.trim();
    if (!finalRif || finalRif === 'SR' || finalRif.toUpperCase() === 'SR') {
      const invisibleSuffix = Date.now().toString().split('').map(d => String.fromCharCode(0x200B + (parseInt(d) % 3))).join('');
      finalRif = 'SR' + invisibleSuffix;
    }

    const payload: any = {
      ...supplierData,
      name: supplierData.name.toUpperCase(),
      rif: finalRif,
      payment_terms: normalizedTerms,
      credit_days: normalizedTerms === 'Crédito' ? (Number(supplierData.credit_days) || 0) : 0,
      custom_payment_terms: normalizedTerms === 'Otro' ? (supplierData.custom_payment_terms || null) : null,
      user_id: finalUserId || null,
    };

    const { data: newSupplier, error: supplierError } = await supabase
      .from('suppliers')
      .insert(payload)
      .select()
      .single();

    if (supplierError) {
      console.error('[SupplierService.create] Error details:', supplierError);
      if (supplierError.code === '23505') { // Unique violation
        if (supplierError.message?.includes('rif')) {
          showError('Ya existe un proveedor con este RIF.');
        } else if (supplierError.message?.includes('code')) {
          showError('Ya existe un proveedor con este código interno.');
        } else {
          showError('El proveedor ya existe (violación de restricción única).');
        }
      } else {
        showError(`Error al crear el proveedor: ${supplierError.message || 'Error desconocido'}`);
      }
      return null;
    }

    // --- AUDIT LOG ---
    logAudit('CREATE_SUPPLIER', {
      table: 'suppliers',
      record_id: newSupplier.id,
      description: `Creación de proveedor ${newSupplier.name} (${newSupplier.code})`,
      name: newSupplier.name,
      rif: newSupplier.rif,
      materials_count: materials.length
    });
    // -----------------

    if (materials && materials.length > 0) {
      const supplierMaterials = materials.map(mat => ({
        supplier_id: newSupplier.id,
        material_id: mat.material_id,
        unit_id: mat.unit_id,
        specification: mat.specification,
        user_id: newSupplier.user_id,
      }));

      const { error: materialsError } = await supabase
        .from('supplier_materials')
        .insert(supplierMaterials);

      if (materialsError) {
        console.error('[SupplierService.create] Error al crear materiales:', materialsError);
        showError('Error al asociar materiales al proveedor.');
        return null;
      }
    }

    return newSupplier;
  },

  update: async (
    id: string,
    updates: Partial<Omit<Supplier, 'id' | 'created_at' | 'updated_at' | 'materials'>>,
    materials: SupplierMaterialPayload[],
  ): Promise<Supplier | null> => {
    const payload = { ...updates };
    if (payload.name) {
      payload.name = payload.name.toUpperCase(); // Convert name to uppercase
    }

    const { data: updatedSupplier, error: supplierError } = await supabase
      .from('suppliers')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (supplierError) {
      console.error('[SupplierService.update] Error:', supplierError);
      showError('Error al actualizar el proveedor.');
      return null;
    }

    // --- CONDITIONAL ARCHIVE LOGIC ---
    if (updates.status === 'Inactive') {
      const archivedQRs = await bulkArchiveQuoteRequestsBySupplier(id);
      const archivedPOs = await purchaseOrderService.bulkArchiveBySupplier(id);

      if (archivedQRs > 0) {
        logAudit('BULK_ARCHIVE_QUOTE_REQUESTS', {
          table: 'quote_requests',
          description: `Archivado masivo de ${archivedQRs} SCs por inactividad de proveedor`,
          supplier_id: id,
          count: archivedQRs
        });
      }
      if (archivedPOs > 0) {
        logAudit('BULK_ARCHIVE_PURCHASE_ORDERS', {
          table: 'purchase_orders',
          description: `Archivado masivo de ${archivedPOs} OCs por inactividad de proveedor`,
          supplier_id: id,
          count: archivedPOs
        });
      }

      if (archivedQRs > 0 || archivedPOs > 0) {
        console.log(`[SupplierService.update] Archived ${archivedQRs} QRs and ${archivedPOs} POs for inactive supplier ${id}.`);
        showError(`Advertencia: Se archivaron ${archivedQRs} Solicitudes de Cotización y ${archivedPOs} Órdenes de Compra activas para este proveedor.`);
      }
    }
    // ---------------------------------

    // --- AUDIT LOG ---
    logAudit('UPDATE_SUPPLIER', {
      table: 'suppliers',
      record_id: id,
      description: 'Actualización de proveedor',
      updates: updates,
      materials_count: materials.length
    });
    // -----------------

    // Obtener las relaciones de materiales existentes
    const { data: existingSupplierMaterials, error: fetchError } = await supabase
      .from('supplier_materials')
      .select('id, material_id, unit_id, specification')
      .eq('supplier_id', id);

    if (fetchError) {
      console.error('[SupplierService.update] Error al obtener materiales existentes:', fetchError);
      showError('Error al actualizar los materiales del proveedor.');
      return null;
    }

    const existingMaterialMap = new Map(existingSupplierMaterials.map(sm => [`${sm.material_id}-${sm.unit_id}`, sm]));
    const newMaterialKeys = new Set(materials.map(mat => `${mat.material_id}-${mat.unit_id}`));

    // Materiales a eliminar (existentes que ya no están en la lista nueva)
    const materialsToDelete = existingSupplierMaterials.filter(sm => !newMaterialKeys.has(`${sm.material_id}-${sm.unit_id}`));
    if (materialsToDelete.length > 0) {
      const { error: deleteError } = await supabase
        .from('supplier_materials')
        .delete()
        .in('id', materialsToDelete.map(sm => sm.id));

      if (deleteError) {
        console.error('[SupplierService.update] Error al eliminar materiales antiguos:', deleteError);
        showError('Error al eliminar materiales antiguos del proveedor.');
        return null;
      }
    }

    // Materiales a insertar/actualizar
    for (const mat of materials) {
      const key = `${mat.material_id}-${mat.unit_id}`;
      const existingSm = existingMaterialMap.get(key);

      if (!existingSm) {
        // Insertar nuevo material
        const { error: insertError } = await supabase
          .from('supplier_materials')
          .insert({
            supplier_id: id,
            material_id: mat.material_id,
            unit_id: mat.unit_id,
            specification: mat.specification,
            user_id: updatedSupplier.user_id,
          });

        if (insertError) {
          console.error('[SupplierService.update] Error al insertar nuevo material:', insertError);
          showError('Error al insertar nuevos materiales para el proveedor.');
          return null;
        }
      } else if (existingSm.specification !== mat.specification) {
        // Actualizar especificación de material existente solo si cambió
        const { error: updateMaterialError } = await supabase
          .from('supplier_materials')
          .update({ specification: mat.specification })
          .eq('id', existingSm.id);

        if (updateMaterialError) {
          console.error('[SupplierService.update] Error al actualizar especificación:', updateMaterialError);
          showError('Error al actualizar la especificación del material del proveedor.');
          return null;
        }
      }
    }

    return updatedSupplier;
  },

  delete: async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[SupplierService.delete] Error:', error);
      throw error;
    }

    // --- AUDIT LOG ---
    logAudit('DELETE_SUPPLIER', {
      table: 'suppliers',
      record_id: id,
      description: 'Eliminación de proveedor'
    });
    // -----------------

    return true;
  },

  searchSmart: async ({
    searchTerm,
    category,
    city,
    limit = 100,
  }: {
    searchTerm?: string | null;
    category?: string | null;
    city?: string | null;
    limit?: number;
  }) => {
    try {
      const { data, error } = await supabase.rpc('search_suppliers_by_term_or_category', {
        p_search_term: searchTerm || null,
        p_category: category || null,
        p_city: city && city !== 'all' ? city : null,
        p_limit: limit,
      });

      if (error) {
        console.error('[SupplierService.searchSmart] Error:', error);
        return [];
      }

      return data || [];
    } catch (e) {
      console.error('[SupplierService.searchSmart] Unexpected error:', e);
      return [];
    }
  },

  search: async (query: string): Promise<Supplier[]> => {
    // Si la consulta está vacía, devuelve todos los proveedores como sugerencias
    if (!query.trim()) {
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .order('name', { ascending: true })
        .limit(10000); // Removed limit(10) and ensured full access for suggestions

      if (error) {
        console.error('[SupplierService.search] Error fetching default suppliers:', error);
        return [];
      }
      return data;
    }

    // Sanitizar query: reemplazar comas y puntos con espacios para evitar romper la sintaxis OR de PostgREST
    const sanitizedQuery = query.replace(/[,.]/g, ' ');

    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .or(`name.ilike.%${sanitizedQuery}%,rif.ilike.%${sanitizedQuery}%`)
      .limit(100);

    if (error) {
      console.error('[SupplierService.search] Error:', error);
      return [];
    }
    return data;
  },

  getById: async (id: string): Promise<Supplier | null> => {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*, materials:supplier_materials(id, material_id, unit_id, specification, materials:materials(id, name, code, category, unit), units_of_measure(id, name)), branches:supplier_branches(*)')
      .eq('id', id)
      .single();

    if (error) {
      console.error('[SupplierService.getById] Error:', error);
      return null;
    }
    return data;
  },

  getPaginated: async (
    page: number,
    pageSize: number,
    searchTerm: string = '',
    statusFilter: string = 'All',
    dataQualityFilter: string = 'All',
    onlyRawMaterials: boolean = false
  ) => {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from('suppliers')
      .select('*', { count: 'exact' });

    if (onlyRawMaterials) {
      query = query.eq('is_raw_material', true);
    }

    if (searchTerm) {
      const sanitizedSearch = searchTerm.replace(/[,.]/g, ' ');
      const searchPattern = `%${sanitizedSearch}%`;
      query = query.or(`name.ilike.${searchPattern},rif.ilike.${searchPattern},code.ilike.${searchPattern},email.ilike.${searchPattern}`);
    }

    if (statusFilter !== 'All') {
      query = query.eq('status', statusFilter);
    }

    if (dataQualityFilter === 'MissingCritical') {
      // Datos Críticos: rif, phone (incluye RIFs genéricos SR o J000000)
      query = query.or('rif.is.null,rif.eq."",rif.like.SR%,rif.ilike.J000000%,phone.is.null,phone.eq.""');
    } else if (dataQualityFilter === 'MissingSecondary') {
      // Datos Secundarios: email, instagram, phone_2, payment_terms, address
      query = query.or('email.is.null,email.eq."",instagram.is.null,instagram.eq."",phone_2.is.null,phone_2.eq."",payment_terms.is.null,payment_terms.eq."",address.is.null,address.eq.""');
    }

    const { data, count, error } = await query
      .range(from, to)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[SupplierService.getPaginated] Error:', error);
      throw error;
    }

    return { data: data as Supplier[], totalCount: count || 0 };
  },

  mergeSuppliers: async (targetId: string, sourceId: string): Promise<boolean> => {
    try {
      const { error } = await supabase.rpc('merge_suppliers_unified', {
        p_target_supplier_id: targetId,
        p_source_supplier_id: sourceId,
      });

      if (error) {
        console.error('[SupplierService.mergeSuppliers] RPC Error:', error);
        showError(`Error al fusionar proveedores: ${error.message}`);
        return false;
      }

      return true;
    } catch (err: any) {
      console.error('[SupplierService.mergeSuppliers] Unexpected error:', err);
      showError(`Error inesperado al fusionar proveedores: ${err?.message || 'Desconocido'}`);
      return false;
    }
  },

  getMergeStats: async (
    sourceSupplierId: string
  ): Promise<{ poCount: number; qrCount: number; branchesCount: number }> => {
    if (!sourceSupplierId) return { poCount: 0, qrCount: 0, branchesCount: 0 };
    const [poRes, qrRes, branchRes] = await Promise.all([
      supabase
        .from('purchase_orders')
        .select('*', { count: 'exact', head: true })
        .eq('supplier_id', sourceSupplierId),
      supabase
        .from('quote_requests')
        .select('*', { count: 'exact', head: true })
        .eq('supplier_id', sourceSupplierId),
      supabase
        .from('supplier_branches')
        .select('*', { count: 'exact', head: true })
        .eq('supplier_id', sourceSupplierId),
    ]);
    return {
      poCount: poRes.count || 0,
      qrCount: qrRes.count || 0,
      branchesCount: branchRes.count || 0,
    };
  },
};

export const {
  getAll: getAllSuppliers,
  create: createSupplier,
  update: updateSupplier,
  delete: deleteSupplier,
  search: searchSuppliers,
  searchSmart: searchSuppliersSmart,
  getById: getSupplierDetails,
  getPaginated: getPaginatedSuppliers,
  mergeSuppliers,
  getMergeStats: getSupplierMergeStats,
} = SupplierService;

export default SupplierService;