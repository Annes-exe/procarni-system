// src/integrations/supabase/services/serviceOrderService.ts

import { supabase } from '../client';
import { showError } from '@/utils/toast';
import { calculateTotals } from '@/utils/calculations';
import { ServiceOrder, ServiceOrderItem, ServiceOrderMaterial } from '../types';
import { logAudit } from './auditLogService';
import { getCurrentUserName } from '@/utils/userUtils';

const ServiceOrderService = {
  getAll: async (statusFilter: 'Active' | 'Archived' | 'Approved' = 'Active'): Promise<ServiceOrder[]> => {
    let query = supabase
      .from('service_orders')
      .select('*, suppliers(name), companies(name), service_order_items(*), service_order_materials(*, materials(name))')
      .order('created_at', { ascending: false });

    if (statusFilter === 'Active') {
      // Incluir 'Draft', 'Sent', 'Rejected'
      query = query.in('status', ['Draft', 'Sent', 'Rejected']);
    } else if (statusFilter === 'Approved') {
      // Solo incluir 'Approved'
      query = query.eq('status', 'Approved');
    } else if (statusFilter === 'Archived') {
      // Solo incluir 'Archived'
      query = query.eq('status', 'Archived');
    }

    const { data, error } = await query;

    if (error) {
      console.error('[ServiceOrderService.getAll] Error:', error);
      showError('Error al cargar órdenes de servicio.');
      return [];
    }
    return data as ServiceOrder[];
  },

  getPaginated: async (
    page: number,
    pageSize: number,
    searchTerm: string = '',
    statusFilter: 'Active' | 'Archived' | 'Approved' = 'Active'
  ): Promise<{ data: ServiceOrder[], count: number }> => {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    // Use standard join
    const selectQuery = '*, suppliers(name), companies(name), service_order_items(*), service_order_materials(*, materials(name))';

    let query = supabase
      .from('service_orders')
      .select(selectQuery, { count: 'exact' });

    if (statusFilter === 'Active') {
      query = query.in('status', ['Draft', 'Sent', 'Rejected']);
    } else if (statusFilter === 'Approved') {
      query = query.eq('status', 'Approved');
    } else if (statusFilter === 'Archived') {
      query = query.eq('status', 'Archived');
    }

    if (searchTerm) {
      const searchPattern = `%${searchTerm}%`;
      
      const { data: matchedSuppliers } = await supabase
        .from('suppliers')
        .select('id')
        .ilike('name', searchPattern);
        
      const supplierIds = matchedSuppliers?.map(s => s.id) || [];
      const isNumericSearch = !isNaN(Number(searchTerm)) && searchTerm.trim() !== '';
      
      const orConditions: string[] = [];
      if (isNumericSearch) {
        orConditions.push(`sequence_number.eq.${Number(searchTerm)}`);
      }
      if (supplierIds.length > 0) {
        orConditions.push(`supplier_id.in.(${supplierIds.join(',')})`);
      }
      
      if (orConditions.length > 0) {
        query = query.or(orConditions.join(','));
      } else {
        query = query.eq('id', '00000000-0000-0000-0000-000000000000'); // Force empty result
      }
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      console.error('[ServiceOrderService.getPaginated] Error:', error);
      showError('Error al cargar órdenes de servicio (paginadas).');
      return { data: [], count: 0 };
    }

    return { data: data as ServiceOrder[], count: count || 0 };
  },

  create: async (orderData: Omit<ServiceOrder, 'id' | 'created_at' | 'sequence_number'>, items: Omit<ServiceOrderItem, 'id' | 'order_id' | 'created_at'>[], materials?: Omit<ServiceOrderMaterial, 'id' | 'service_order_id' | 'created_at'>[]): Promise<ServiceOrder | null> => {
    const creatorName = (orderData as { created_by?: string }).created_by || await getCurrentUserName(orderData.user_id);
    const payload = {
      ...orderData,
      created_by: creatorName,
    };

    const { data: newOrder, error: orderError } = await supabase
      .from('service_orders')
      .insert(payload)
      .select()
      .single();

    if (orderError) {
      console.error('[ServiceOrderService.create] Error:', orderError);
      showError('Error al crear la orden de servicio.');
      return null;
    }

    // --- AUDIT LOG ---
    logAudit('CREATE_SERVICE_ORDER', {
      table: 'service_orders',
      record_id: newOrder.id,
      description: `Creación de Orden de Servicio #${newOrder.sequence_number}`,
      sequence_number: newOrder.sequence_number,
      supplier_id: newOrder.supplier_id,
      company_id: newOrder.company_id,
      items_count: items.length
    });
    // -----------------

    if (items && items.length > 0) {
      const orderItems = items.map(item => ({
        order_id: newOrder.id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_rate: item.tax_rate,
        is_exempt: item.is_exempt,
        sales_percentage: item.sales_percentage,
        discount_percentage: item.discount_percentage,
      }));

      const { error: itemsError } = await supabase
        .from('service_order_items')
        .insert(orderItems);

      if (itemsError) {
        console.error('[ServiceOrderService.create] Error al crear ítems:', itemsError);
        showError('Error al crear los ítems de la orden de servicio.');
        return null;
      }
    }

    // 3. Insert materials (if any)
    if (materials && materials.length > 0) {
      const orderMaterials = materials.map(mat => ({
        service_order_id: newOrder.id,
        supplier_id: mat.supplier_id,
        material_id: mat.material_id || null,
        material_name: mat.material_name || '',
        supplier_code: mat.supplier_code || null,
        description: mat.description || null,
        quantity: mat.quantity,
        unit: mat.unit || null,
        unit_price: mat.unit_price,
        tax_rate: mat.tax_rate,
        is_exempt: mat.is_exempt,
        sales_percentage: mat.sales_percentage || 0,
        discount_percentage: mat.discount_percentage || 0,
        unit_id: mat.unit_id || null,
      }));

      const { error: materialsError } = await supabase
        .from('service_order_materials')
        .insert(orderMaterials);

      if (materialsError) {
        console.error('[ServiceOrderService.create] Error al crear materiales:', materialsError);
        showError('Error al crear los materiales de la orden de servicio.');
        return null;
      }

      // --- Record Price History ---
      const priceHistoryEntries = materials
        .filter(mat => mat.material_id && mat.unit_price > 0)
        .map(mat => ({
          material_id: mat.material_id!,
          supplier_id: mat.supplier_id, // Use the material's supplier
          unit_price: mat.unit_price,
          currency: newOrder.currency,
          exchange_rate: newOrder.exchange_rate,
          service_order_id: newOrder.id,
          user_id: newOrder.user_id,
          unit: mat.unit,
          unit_id: mat.unit_id,
        }));

      if (priceHistoryEntries.length > 0) {
        const { error: historyError } = await supabase
          .from('price_history')
          .insert(priceHistoryEntries);

        if (historyError) {
          console.error('[ServiceOrderService.create] Error al registrar historial de precios:', historyError);
        }
      }
    }

    return newOrder as ServiceOrder;
  },

  update: async (id: string, updates: Partial<Omit<ServiceOrder, 'id' | 'created_at'>>, items: Omit<ServiceOrderItem, 'id' | 'order_id' | 'created_at'>[], materials?: Omit<ServiceOrderMaterial, 'id' | 'service_order_id' | 'created_at'>[]): Promise<ServiceOrder | null> => {
    const editorName = (updates as { updated_by?: string }).updated_by || await getCurrentUserName();
    const payload = {
      ...updates,
      updated_by: editorName,
      updated_at: new Date().toISOString(),
    };

    const { data: updatedOrder, error: orderError } = await supabase
      .from('service_orders')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (orderError) {
      console.error('[ServiceOrderService.update] Error:', orderError);
      showError('Error al actualizar la orden de servicio.');
      return null;
    }

    // --- AUDIT LOG ---
    logAudit('UPDATE_SERVICE_ORDER', {
      table: 'service_orders',
      record_id: id,
      description: 'Actualización de Orden de Servicio',
      sequence_number: updatedOrder.sequence_number,
      updates: updates,
      items_count: items.length
    });
    // -----------------

    // 1. Eliminar ítems existentes
    const { error: deleteError } = await supabase
      .from('service_order_items')
      .delete()
      .eq('order_id', id);

    if (deleteError) {
      console.error('[ServiceOrderService.update] Error al eliminar ítems antiguos:', deleteError);
      showError('Error al actualizar los ítems de la orden de servicio.');
      return null;
    }

    // 2. Insertar nuevos ítems
    if (items && items.length > 0) {
      const orderItems = items.map(item => ({
        order_id: id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_rate: item.tax_rate,
        is_exempt: item.is_exempt,
        sales_percentage: item.sales_percentage,
        discount_percentage: item.discount_percentage,
      }));

      const { error: itemsError } = await supabase
        .from('service_order_items')
        .insert(orderItems);

      if (itemsError) {
        console.error('[ServiceOrderService.update] Error al crear nuevos ítems:', itemsError);
        showError('Error al actualizar los ítems de la orden de servicio.');
        return null;
      }
    }

    // 3. Handle Materials (Delete old, Insert new) and Update Price History
    if (materials) { // Only if materials array is provided
      // Delete existing materials
      const { error: deleteMaterialsError } = await supabase
        .from('service_order_materials')
        .delete()
        .eq('service_order_id', id);

      if (deleteMaterialsError) {
        console.error('[ServiceOrderService.update] Error al eliminar materiales antiguos:', deleteMaterialsError);
        // We might want to stop here or continue? Continuing for now.
      }

      // Insert new materials
      if (materials.length > 0) {
        const orderMaterials = materials.map(mat => ({
          service_order_id: id,
          supplier_id: mat.supplier_id,
          material_id: mat.material_id,
          quantity: mat.quantity,
          unit_price: mat.unit_price,
          tax_rate: mat.tax_rate,
          is_exempt: mat.is_exempt,
          supplier_code: mat.supplier_code,
          unit: mat.unit,
          unit_id: mat.unit_id,
          description: mat.description,
          sales_percentage: mat.sales_percentage,
          discount_percentage: mat.discount_percentage,
        }));

        const { error: materialsError } = await supabase
          .from('service_order_materials')
          .insert(orderMaterials);

        if (materialsError) {
          console.error('[ServiceOrderService.update] Error al crear nuevos materiales:', materialsError);
          showError('Error al actualizar los materiales de la orden.');
          return null;
        }

        // --- Update Price History ---
        // 1. Delete existing price history for this Service Order
        const { error: deleteHistoryError } = await supabase
          .from('price_history')
          .delete()
          .eq('service_order_id', id);

        if (deleteHistoryError) {
          console.error('[ServiceOrderService.update] Error al limpiar historial de precios:', deleteHistoryError);
        }

        // 2. Insert new price history
        const priceHistoryEntries = materials
          .filter(mat => mat.material_id && mat.unit_price > 0)
          .map(mat => ({
            material_id: mat.material_id!,
            supplier_id: mat.supplier_id,
            unit_price: mat.unit_price,
            currency: updatedOrder.currency,
            exchange_rate: updatedOrder.exchange_rate,
            service_order_id: id,
            user_id: updatedOrder.user_id,
            unit: mat.unit,
            unit_id: mat.unit_id,
          }));

        if (priceHistoryEntries.length > 0) {
          const { error: historyError } = await supabase
            .from('price_history')
            .insert(priceHistoryEntries);

          if (historyError) {
            console.error('[ServiceOrderService.update] Error al registrar historial de precios:', historyError);
          }
        }
      }
    }

    return updatedOrder as ServiceOrder;
  },

  updateStatus: async (id: string, newStatus: 'Draft' | 'Sent' | 'Approved' | 'Rejected' | 'Archived' | 'Credit' | 'ToPay' | 'Paid'): Promise<boolean> => {
    const editorName = await getCurrentUserName();
    const updateData: {
      status: string;
      updated_by: string;
      updated_at: string;
      paid_amount?: number;
    } = {
      status: newStatus,
      updated_by: editorName,
      updated_at: new Date().toISOString(),
    };

    if (newStatus === 'Paid') {
      try {
        // Fetch order with items and materials to calculate total
        const { data: order } = await supabase
          .from('service_orders')
          .select('*, service_order_items(*), service_order_materials(*)')
          .eq('id', id)
          .single();

        if (order) {
          interface CalcItemSource {
            quantity: number;
            unit_price: number;
            tax_rate?: number;
            is_exempt?: boolean;
            sales_percentage?: number | null;
            discount_percentage?: number | null;
          }
          const items = [
            ...((order.service_order_items as CalcItemSource[] | undefined)?.map((item) => ({
              quantity: item.quantity,
              unit_price: item.unit_price,
              tax_rate: item.tax_rate,
              is_exempt: item.is_exempt,
              sales_percentage: item.sales_percentage || 0,
              discount_percentage: item.discount_percentage || 0,
            })) || []),
            ...((order.service_order_materials as CalcItemSource[] | undefined)?.map((item) => ({
              quantity: item.quantity,
              unit_price: item.unit_price,
              tax_rate: item.tax_rate,
              is_exempt: item.is_exempt,
              sales_percentage: item.sales_percentage || 0,
              discount_percentage: item.discount_percentage || 0,
            })) || [])
          ];

          const totals = calculateTotals(items);
          updateData.paid_amount = totals.total;
        }
      } catch (e) {
        console.error('[ServiceOrderService.updateStatus] Error calculating paid_amount:', e);
      }
    }

    const { error } = await supabase
      .from('service_orders')
      .update(updateData)
      .eq('id', id);

    if (error) {
      console.error(`[ServiceOrderService.updateStatus] Error updating status to ${newStatus}:`, error);
      showError(`Error al actualizar el estado de la orden de servicio a ${newStatus}.`);
      return false;
    }

    // --- AUDIT LOG ---
    logAudit('UPDATE_SERVICE_ORDER_STATUS', {
      table: 'service_orders',
      record_id: id,
      description: `Cambio de estado a ${newStatus}`,
      new_status: newStatus
    });
    // -----------------

    return true;
  },

  archive: async (id: string): Promise<boolean> => {
    return ServiceOrderService.updateStatus(id, 'Archived');
  },

  unarchive: async (id: string): Promise<boolean> => {
    return ServiceOrderService.updateStatus(id, 'Draft');
  },

  delete: async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('service_orders')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[ServiceOrderService.delete] Error:', error);
      showError('Error al eliminar la orden de servicio.');
      return false;
    }

    // --- AUDIT LOG ---
    logAudit('DELETE_SERVICE_ORDER', {
      table: 'service_orders',
      record_id: id,
      description: 'Eliminación permanente de Orden de Servicio'
    });
    // -----------------

    return true;
  },

  getById: async (id: string): Promise<ServiceOrder | null> => {
    const { data: order, error } = await supabase
      .from('service_orders')
      .select('*, suppliers(*), companies(*), profiles:user_id(id, first_name, last_name, username, email)')
      .eq('id', id)
      .single();

    if (error) {
      console.error('[ServiceOrderService.getById] Error:', error);
      return null;
    }

    // Manually fetch items to ensure they are retrieved regardless of join issues
    const { data: items, error: itemsError } = await supabase
      .from('service_order_items')
      .select('*')
      .eq('order_id', id);

    if (itemsError) {
      console.error('[ServiceOrderService.getById] Error fetching items:', itemsError);
    }

    // Manually fetch materials with supplier name and material name
    const { data: materials, error: materialsError } = await supabase
      .from('service_order_materials')
      .select('*, suppliers(name), materials(name)')
      .eq('service_order_id', id);

    if (materialsError) {
      console.error('[ServiceOrderService.getById] Error fetching materials:', materialsError);
    }

    // Attach items and materials to order object manually
    const orderWithItems = {
      ...order,
      service_order_items: items || [],
      service_order_materials: materials || []
    };

    return orderWithItems as ServiceOrder;
  },
};

export const {
  getAll: getAllServiceOrders,
  create: createServiceOrder,
  update: updateServiceOrder,
  delete: deleteServiceOrder,
  getById: getServiceOrderDetails,
  archive: archiveServiceOrder,
  unarchive: unarchiveServiceOrder,
  updateStatus: updateServiceOrderStatus,
} = ServiceOrderService;