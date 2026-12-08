import { supabase } from '../client';

export interface DraftPurchaseOrderPayload {
  supplier_id: string;
  company_id: string;
  currency: string;
  exchange_rate?: number | null;
  created_by?: string;
  user_id: string;
  delivery_date?: string;
  payment_terms?: string;
  custom_payment_terms?: string | null;
  credit_days?: number;
  observations?: string;
}

export interface DraftPurchaseOrderItemPayload {
  material_name: string;
  quantity: number;
  unit_price: number;
  tax_rate?: number;
  is_exempt?: boolean;
  unit?: string;
}

export interface ApprovePurchaseOrderUpdates {
  status: string;
  payment_terms: string;
  credit_days: number;
  reception_status?: string;
}

export const PurchaseOrderService = {
  syncDraftPreviewOrder: async (
    orderData: DraftPurchaseOrderPayload,
    itemsData: DraftPurchaseOrderItemPayload[],
    existingOrderId?: string | null
  ): Promise<string> => {
    let currentOrderId = existingOrderId || null;

    if (!currentOrderId) {
      const { data: newOrder, error: createError } = await supabase
        .from('purchase_orders')
        .insert({
          supplier_id: orderData.supplier_id,
          company_id: orderData.company_id,
          currency: orderData.currency,
          exchange_rate: orderData.exchange_rate,
          status: 'Draft',
          created_by: orderData.created_by,
          user_id: orderData.user_id,
          delivery_date: orderData.delivery_date,
          payment_terms: orderData.payment_terms,
          custom_payment_terms: orderData.custom_payment_terms,
          credit_days: orderData.credit_days,
          observations: orderData.observations,
        })
        .select('id')
        .single();

      if (createError || !newOrder) {
        console.error('[PurchaseOrderService.syncDraftPreviewOrder] Error creating temporary order:', createError);
        throw new Error('Error al crear la orden temporal para la previsualización.');
      }
      currentOrderId = newOrder.id;
    }

    await supabase.from('purchase_order_items').delete().eq('order_id', currentOrderId);

    if (itemsData.length > 0) {
      const itemsWithOrderId = itemsData.map((item) => ({
        ...item,
        order_id: currentOrderId,
      }));
      const { error: itemsError } = await supabase
        .from('purchase_order_items')
        .insert(itemsWithOrderId);

      if (itemsError) {
        console.error('[PurchaseOrderService.syncDraftPreviewOrder] Error inserting temporary order items:', itemsError);
        throw new Error('Error al insertar ítems temporales para la previsualización.');
      }
    }

    return currentOrderId;
  },

  cleanupDraftPreviewOrder: async (orderId: string, userId: string): Promise<void> => {
    const { data: orderToDelete, error: fetchCleanupError } = await supabase
      .from('purchase_orders')
      .select('id')
      .eq('id', orderId)
      .eq('user_id', userId)
      .eq('status', 'Draft')
      .single();

    if (fetchCleanupError && fetchCleanupError.code !== 'PGRST116') {
      console.error('[PurchaseOrderService.cleanupDraftPreviewOrder] Error fetching order for cleanup:', fetchCleanupError);
      return;
    }

    if (orderToDelete) {
      await supabase.from('purchase_order_items').delete().eq('order_id', orderToDelete.id);
      await supabase.from('purchase_orders').delete().eq('id', orderToDelete.id);
    }
  },

  approveOrder: async (orderId: string, updates: ApprovePurchaseOrderUpdates): Promise<void> => {
    const { error } = await supabase
      .from('purchase_orders')
      .update(updates)
      .eq('id', orderId);

    if (error) throw error;
  },

  markOrderPaid: async (
    orderId: string,
    totalAmount: number,
    currentPaid: number,
    currency: string
  ): Promise<void> => {
    const { error: updateError } = await supabase
      .from('purchase_orders')
      .update({ status: 'Paid', paid_amount: totalAmount })
      .eq('id', orderId);

    if (updateError) throw updateError;

    const remainingAmount = Number((totalAmount - currentPaid).toFixed(2));

    if (remainingAmount > 0) {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id || null;

      const { error: txError } = await supabase.from('payment_transactions').insert({
        order_id: orderId,
        order_type: 'purchase_order',
        amount: remainingAmount,
        currency,
        exchange_rate: null,
        converted_amount: remainingAmount,
        registered_by: userId,
        previous_paid: currentPaid,
        new_paid: totalAmount,
        notes: 'Pago completo de saldo remanente registrado',
      });

      if (txError) throw txError;
    }
  },
};

export default PurchaseOrderService;
