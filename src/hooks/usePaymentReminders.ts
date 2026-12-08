import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { currencyService } from '@/services/currencyService';
import { calculateTotals } from '@/utils/calculations';
import { showError, showSuccess, showLoading, dismissToast, showWarning } from '@/utils/toast';
import { useSession } from '@/components/SessionContextProvider';
import {
  OrderItem,
  PaymentTransaction,
  KardexRecord,
  SortOption,
  exportKardexXLSX,
  exportKardexPDF,
  exportPrepagoXLSX,
  exportPrepagoPDF,
} from '@/utils/paymentExports';

const getLocalDateString = (dateObjOrStr: Date | string) => {
  if (!dateObjOrStr) return '';
  const d = new Date(dateObjOrStr);
  if (isNaN(d.getTime())) return '';

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function usePaymentReminders() {
  const queryClient = useQueryClient();
  const { role, session } = useSession();
  const isAdmin = role === 'admin' || role === 'administrador';

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('urgency');
  const [selectedSupplierFilter, setSelectedSupplierFilter] = useState<string>('all');
  const [startDateFilter, setStartDateFilter] = useState<string>('');
  const [endDateFilter, setEndDateFilter] = useState<string>('');

  // Prepago Report Modal States
  const [isPrepagoDialogOpen, setIsPrepagoDialogOpen] = useState(false);
  const [prepagoSort, setPrepagoSort] = useState<string>('urgency');
  const [prepagoSupplier, setPrepagoSupplier] = useState<string>('all');
  const [prepagoStartDate, setPrepagoStartDate] = useState<string>('');
  const [prepagoEndDate, setPrepagoEndDate] = useState<string>('');
  const [prepagoSearchFact, setPrepagoSearchFact] = useState<string>('');

  // Abono Modal States
  const [isAbonoDialogOpen, setIsAbonoDialogOpen] = useState(false);
  const [selectedOrderForAbono, setSelectedOrderForAbono] = useState<OrderItem | null>(null);
  const [abonoAmount, setAbonoAmount] = useState('');
  const [abonoCurrency, setAbonoCurrency] = useState<'USD' | 'VES' | 'EUR'>('VES');
  const [abonoExchangeRate, setAbonoExchangeRate] = useState('');
  const [orderCurrencyDailyRate, setOrderCurrencyDailyRate] = useState<number | null>(null);
  const [isSubmittingAbono, setIsSubmittingAbono] = useState(false);

  // Admin Simulated Payment Modal States
  const [isSimulatedDialogOpen, setIsSimulatedDialogOpen] = useState(false);
  const [selectedOrderForSimulated, setSelectedOrderForSimulated] = useState<OrderItem | null>(null);
  const [simulatedNotes, setSimulatedNotes] = useState('[PAGO TRANSITORIO POR SISTEMA - MÓDULO CXP EN DESARROLLO]');
  const [isSubmittingSimulated, setIsSubmittingSimulated] = useState(false);

  const [isBatchSimulatedDialogOpen, setIsBatchSimulatedDialogOpen] = useState(false);
  const [selectedOrderIdsForBatch, setSelectedOrderIdsForBatch] = useState<string[]>([]);
  const [batchSimulatedNotes, setBatchSimulatedNotes] = useState(
    '[PAGO TRANSITORIO MASIVO POR SISTEMA - MÓDULO CXP EN DESARROLLO]'
  );
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);

  // Fetch Credit Orders
  const { data: orders, isLoading, isError, refetch } = useQuery<OrderItem[]>({
    queryKey: ['creditOrdersDashboardFull'],
    queryFn: async () => {
      const [posResponse, sosResponse] = await Promise.all([
        supabase
          .from('purchase_orders')
          .select(
            'id, sequence_number, issue_date, credit_days, created_at, status, payment_terms, currency, exchange_rate, paid_amount, observations, suppliers(name), purchase_order_items(quantity, unit_price, tax_rate, is_exempt, sales_percentage, discount_percentage)'
          )
          .eq('payment_terms', 'Crédito')
          .in('status', ['Credit', 'ToPay', 'Paid']),
        supabase
          .from('service_orders')
          .select(
            'id, sequence_number, issue_date, credit_days, created_at, status, payment_terms, currency, exchange_rate, paid_amount, observations, suppliers(name), service_order_items(quantity, unit_price, tax_rate, is_exempt, sales_percentage, discount_percentage), service_order_materials(quantity, unit_price, tax_rate, is_exempt, sales_percentage, discount_percentage)'
          ),
      ]);

      if (posResponse.error) console.error('Error fetching POs:', posResponse.error);
      if (sosResponse.error) console.error('Error fetching SOs:', sosResponse.error);

      const pos = (posResponse.data || []).map((po) => {
        const year = po.created_at ? new Date(po.created_at).getFullYear() : new Date().getFullYear();
        const month = po.created_at ? String(new Date(po.created_at).getMonth() + 1).padStart(2, '0') : '01';
        const totals = calculateTotals(po.purchase_order_items || []);
        return {
          ...po,
          totalAmount: totals.total,
          baseImponible: totals.baseImponible,
          montoIVA: totals.montoIVA,
          type: 'purchase_order' as const,
          displayId: `OC-${year}-${month}-${String(po.sequence_number).padStart(3, '0')}`,
        };
      });

      const sos = (sosResponse.data || [])
        .filter((so) => so.payment_terms === 'Crédito' && ['Credit', 'ToPay', 'Paid'].includes(so.status))
        .map((so) => {
          const year = so.created_at ? new Date(so.created_at).getFullYear() : new Date().getFullYear();
          const month = so.created_at ? String(new Date(so.created_at).getMonth() + 1).padStart(2, '0') : '01';
          const items = [...(so.service_order_items || []), ...(so.service_order_materials || [])];
          const totals = calculateTotals(items);
          return {
            ...so,
            totalAmount: totals.total,
            baseImponible: totals.baseImponible,
            montoIVA: totals.montoIVA,
            type: 'service_order' as const,
            displayId: `OS-${year}-${month}-${String(so.sequence_number).padStart(3, '0')}`,
          };
        });

      return [...pos, ...sos] as OrderItem[];
    },
  });

  // Fetch Kardex Payment Transactions
  const {
    data: rawTransactions,
    isLoading: isLoadingKardex,
    isError: isErrorKardex,
    refetch: refetchKardex,
  } = useQuery<PaymentTransaction[]>({
    queryKey: ['paymentTransactionsKardex'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .order('payment_date', { ascending: false });
      if (error) throw error;
      return data as PaymentTransaction[];
    },
  });

  const kardexRecords: KardexRecord[] = useMemo(() => {
    if (!rawTransactions || !orders) return [];
    return rawTransactions.map((tx) => {
      const matchedOrder = orders.find((o) => o.id === tx.order_id);
      return {
        ...tx,
        displayId: matchedOrder?.displayId || 'Documento',
        supplierName: matchedOrder?.suppliers?.name || 'Desconocido',
        totalAmount: matchedOrder?.totalAmount || 0,
        orderCurrency: matchedOrder?.currency || tx.currency,
      };
    });
  }, [rawTransactions, orders]);

  const filteredKardex = useMemo(() => {
    let result = [...kardexRecords];

    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(
        (r) => r.displayId.toLowerCase().includes(lower) || r.supplierName.toLowerCase().includes(lower)
      );
    }

    if (selectedSupplierFilter !== 'all') {
      result = result.filter((r) => r.supplierName === selectedSupplierFilter);
    }

    if (startDateFilter) {
      result = result.filter((r) => getLocalDateString(r.payment_date) >= startDateFilter);
    }

    if (endDateFilter) {
      result = result.filter((r) => getLocalDateString(r.payment_date) <= endDateFilter);
    }

    return result;
  }, [kardexRecords, searchTerm, selectedSupplierFilter, startDateFilter, endDateFilter]);

  useEffect(() => {
    if (!orders || orders.length === 0) return;

    const pending = orders.filter((o) => o.status !== 'Paid');
    let vencidosCount = 0;
    let vencenHoyCount = 0;
    let vencenProntoCount = 0;

    pending.forEach((order) => {
      const issueDateObj = new Date(order.issue_date || '');
      const creditDaysVal = order.credit_days || 0;
      const dueDateVal = issueDateObj.getTime() + creditDaysVal * 24 * 60 * 60 * 1000;
      const daysLeft = Math.ceil((dueDateVal - new Date().getTime()) / (1000 * 60 * 60 * 24));

      if (daysLeft < 0) vencidosCount++;
      else if (daysLeft === 0) vencenHoyCount++;
      else if (daysLeft > 0 && daysLeft <= 3) vencenProntoCount++;
    });

    if (vencidosCount > 0) {
      showWarning(`Hay ${vencidosCount} factura(s) de crédito VENCIDA(S). Por favor revise las cuentas por pagar.`);
    }
    if (vencenHoyCount > 0) {
      showWarning(`Hay ${vencenHoyCount} factura(s) de crédito que VENCE(N) HOY.`);
    }
    if (vencenProntoCount > 0) {
      showWarning(`Hay ${vencenProntoCount} factura(s) de crédito por vencer en los próximos 3 días.`);
    }
  }, [orders]);

  const frequentSuppliers = useMemo(() => {
    if (!orders || orders.length === 0) return [];
    const counts: Record<string, { count: number; name: string }> = {};
    orders.forEach((order) => {
      const supName = order.suppliers?.name || 'Desconocido';
      if (!counts[supName]) counts[supName] = { count: 0, name: supName };
      counts[supName].count += 1;
    });

    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [orders]);

  const addAbonoMutation = useMutation({
    mutationFn: async ({
      order,
      amount,
      convertedAmount,
      paymentCurrency,
      exchangeRate,
    }: {
      order: OrderItem;
      amount: number;
      convertedAmount: number;
      paymentCurrency: 'USD' | 'VES' | 'EUR';
      exchangeRate: number | null;
    }) => {
      const currentPaid = order.paid_amount || 0;
      const newPaid = Number((currentPaid + convertedAmount).toFixed(2));
      const shouldMarkAsPaid = newPaid >= order.totalAmount - 0.01;
      const updatedStatus = shouldMarkAsPaid ? 'Paid' : order.status;
      const tableName = order.type === 'purchase_order' ? 'purchase_orders' : 'service_orders';

      const { error: updateError } = await supabase
        .from(tableName)
        .update({ paid_amount: newPaid, status: updatedStatus })
        .eq('id', order.id);

      if (updateError) throw updateError;

      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id || null;

      const { error: txError } = await supabase.from('payment_transactions').insert({
        order_id: order.id,
        order_type: order.type,
        amount,
        currency: paymentCurrency,
        exchange_rate: exchangeRate,
        converted_amount: convertedAmount,
        registered_by: userId,
        previous_paid: currentPaid,
        new_paid: newPaid,
        notes: `Abono registrado en ${paymentCurrency}`,
      });

      if (txError) throw txError;
      return { shouldMarkAsPaid };
    },
    onSuccess: (res) => {
      showSuccess(
        res.shouldMarkAsPaid
          ? '¡Abono registrado! El saldo total ha sido cubierto y la orden se marcó como Pagada.'
          : 'Abono registrado exitosamente.'
      );
      queryClient.invalidateQueries({ queryKey: ['creditOrdersDashboardFull'] });
      queryClient.invalidateQueries({ queryKey: ['paymentTransactionsKardex'] });
      setIsAbonoDialogOpen(false);
      setSelectedOrderForAbono(null);
      setAbonoAmount('');
    },
    onError: (error) => {
      console.error('Error recording abono:', error);
      showError('Ocurrió un error al registrar el abono.');
    },
  });

  const handleOpenAbonoDialog = useCallback((order: OrderItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedOrderForAbono(order);
    setAbonoCurrency('VES');
    setAbonoExchangeRate(String(order.exchange_rate || ''));
    setAbonoAmount('');
    setIsAbonoDialogOpen(true);
  }, []);

  useEffect(() => {
    if (!selectedOrderForAbono || !isAbonoDialogOpen) return;

    const fetchOrderRate = async () => {
      if (selectedOrderForAbono.currency === 'VES') {
        setOrderCurrencyDailyRate(1);
        return;
      }
      try {
        const obj =
          selectedOrderForAbono.currency === 'EUR'
            ? await currencyService.getEurRate()
            : await currencyService.getUsdRate();
        setOrderCurrencyDailyRate(obj.promedio || obj.valor);
      } catch (e) {
        console.error('Error loading order daily rate:', e);
        setOrderCurrencyDailyRate(selectedOrderForAbono.exchange_rate || 1);
      }
    };
    fetchOrderRate();

    if (selectedOrderForAbono.currency === abonoCurrency) {
      setAbonoExchangeRate('');
      return;
    }

    const fetchRate = async () => {
      try {
        let rate = 1;
        if (abonoCurrency === 'VES') {
          const obj =
            selectedOrderForAbono.currency === 'EUR'
              ? await currencyService.getEurRate()
              : await currencyService.getUsdRate();
          rate = obj.promedio || obj.valor;
        } else if (selectedOrderForAbono.currency === 'VES') {
          const obj =
            abonoCurrency === 'EUR' ? await currencyService.getEurRate() : await currencyService.getUsdRate();
          rate = obj.promedio || obj.valor;
        } else {
          const [eurObj, usdObj] = await Promise.all([currencyService.getEurRate(), currencyService.getUsdRate()]);
          rate = (eurObj.promedio || eurObj.valor) / (usdObj.promedio || usdObj.valor);
        }

        if (rate && rate > 0) {
          setAbonoExchangeRate(rate.toFixed(4));
        }
      } catch (e) {
        console.error('Error fetching conversion exchange rate:', e);
        setAbonoExchangeRate(String(selectedOrderForAbono.exchange_rate || ''));
      }
    };

    fetchRate();
  }, [abonoCurrency, selectedOrderForAbono, isAbonoDialogOpen]);

  const handleRegisterAbono = useCallback(async () => {
    if (!selectedOrderForAbono || !abonoAmount || Number(abonoAmount) <= 0) {
      showError('Por favor ingrese un monto válido.');
      return;
    }

    try {
      const tableName = selectedOrderForAbono.type === 'purchase_order' ? 'purchase_orders' : 'service_orders';
      const { data: latestOrder, error } = await supabase
        .from(tableName)
        .select('paid_amount, status')
        .eq('id', selectedOrderForAbono.id)
        .single();

      if (error) throw error;

      if (latestOrder) {
        const latestPaid = latestOrder.paid_amount || 0;
        const currentPaidLocal = selectedOrderForAbono.paid_amount || 0;
        if (Math.abs(latestPaid - currentPaidLocal) > 0.01 || latestOrder.status !== selectedOrderForAbono.status) {
          showError('Los datos de este documento han cambiado. La vista se recargará.');
          queryClient.invalidateQueries({ queryKey: ['creditOrdersDashboardFull'] });
          setIsAbonoDialogOpen(false);
          return;
        }
      }
    } catch (e) {
      console.error('Error verifying concurrency:', e);
    }

    const inputAmt = Number(abonoAmount);
    let convertedAmount = inputAmt;

    if (selectedOrderForAbono.currency !== abonoCurrency) {
      const rate = Number(abonoExchangeRate);
      if (!rate || rate <= 0) {
        showError('Por favor ingrese una tasa de cambio válida para la conversión.');
        return;
      }

      if (selectedOrderForAbono.currency === 'VES') convertedAmount = inputAmt * rate;
      else if (abonoCurrency === 'VES') convertedAmount = inputAmt / rate;
      else if (selectedOrderForAbono.currency === 'USD' && abonoCurrency === 'EUR') convertedAmount = inputAmt * rate;
      else if (selectedOrderForAbono.currency === 'EUR' && abonoCurrency === 'USD') convertedAmount = inputAmt / rate;
    }

    const currentPaid = selectedOrderForAbono.paid_amount || 0;
    const remaining = selectedOrderForAbono.totalAmount - currentPaid;

    if (convertedAmount > remaining + 0.05) {
      showError(
        `El monto ingresado (${convertedAmount.toFixed(2)} ${selectedOrderForAbono.currency}) supera el saldo pendiente de ${remaining.toFixed(2)} ${selectedOrderForAbono.currency}.`
      );
      return;
    }

    setIsSubmittingAbono(true);
    const toastId = showLoading('Procesando abono...');

    try {
      await addAbonoMutation.mutateAsync({
        order: selectedOrderForAbono,
        amount: inputAmt,
        convertedAmount,
        paymentCurrency: abonoCurrency,
        exchangeRate: selectedOrderForAbono.currency !== abonoCurrency ? Number(abonoExchangeRate) : null,
      });
    } finally {
      dismissToast(toastId);
      setIsSubmittingAbono(false);
    }
  }, [selectedOrderForAbono, abonoAmount, abonoCurrency, abonoExchangeRate, queryClient, addAbonoMutation]);

  const convertedAbonoPreview = useMemo(() => {
    if (!selectedOrderForAbono || !abonoAmount || isNaN(Number(abonoAmount))) return null;
    const inputAmt = Number(abonoAmount);
    if (selectedOrderForAbono.currency === abonoCurrency) return null;

    const rate = Number(abonoExchangeRate);
    if (!rate || rate <= 0) return 'Tasa inválida';

    if (selectedOrderForAbono.currency === 'VES') return `${(inputAmt * rate).toFixed(2)} VES`;
    if (abonoCurrency === 'VES') return `${(inputAmt / rate).toFixed(2)} ${selectedOrderForAbono.currency}`;
    if (selectedOrderForAbono.currency === 'USD' && abonoCurrency === 'EUR') return `${(inputAmt * rate).toFixed(2)} USD`;
    if (selectedOrderForAbono.currency === 'EUR' && abonoCurrency === 'USD') return `${(inputAmt / rate).toFixed(2)} EUR`;
    return null;
  }, [selectedOrderForAbono, abonoAmount, abonoCurrency, abonoExchangeRate]);

  const handleOpenSimulatedDialog = useCallback((order: OrderItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedOrderForSimulated(order);
    setSimulatedNotes(`[PAGO TRANSITORIO POR SISTEMA - MÓDULO CXP EN DESARROLLO] Documento: ${order.displayId}`);
    setIsSimulatedDialogOpen(true);
  }, []);

  const handleExecuteSimulatedPayment = useCallback(async () => {
    if (!selectedOrderForSimulated) return;
    setIsSubmittingSimulated(true);
    const toastId = showLoading('Procesando pago transitorio por sistema...');

    try {
      const order = selectedOrderForSimulated;
      const currentPaid = order.paid_amount || 0;
      const remaining = Number((order.totalAmount - currentPaid).toFixed(2));
      const tableName = order.type === 'purchase_order' ? 'purchase_orders' : 'service_orders';

      const { error: updateError } = await supabase
        .from(tableName)
        .update({ paid_amount: order.totalAmount, status: 'Paid' })
        .eq('id', order.id);

      if (updateError) throw updateError;

      const { error: txError } = await supabase.from('payment_transactions').insert({
        order_id: order.id,
        order_type: order.type,
        amount: remaining > 0 ? remaining : order.totalAmount,
        currency: order.currency,
        exchange_rate: order.exchange_rate,
        converted_amount: remaining > 0 ? remaining : order.totalAmount,
        registered_by: session?.user?.id || null,
        previous_paid: currentPaid,
        new_paid: order.totalAmount,
        notes: simulatedNotes.trim() || '[PAGO TRANSITORIO POR SISTEMA - MÓDULO CXP EN DESARROLLO]',
      });

      if (txError) throw txError;

      showSuccess(`¡Orden ${order.displayId} marcada como Pagada con etiqueta transitoria de sistema!`);
      queryClient.invalidateQueries({ queryKey: ['creditOrdersDashboardFull'] });
      queryClient.invalidateQueries({ queryKey: ['paymentTransactionsKardex'] });
      setIsSimulatedDialogOpen(false);
      setSelectedOrderForSimulated(null);
    } catch (err) {
      console.error('Error executing simulated payment:', err);
      showError('Ocurrió un error al registrar el pago transitorio por sistema.');
    } finally {
      dismissToast(toastId);
      setIsSubmittingSimulated(false);
    }
  }, [selectedOrderForSimulated, session?.user?.id, simulatedNotes, queryClient]);

  const pendingOrders = useMemo(() => orders?.filter((o) => o.status !== 'Paid') || [], [orders]);
  const paidOrders = useMemo(() => orders?.filter((o) => o.status === 'Paid') || [], [orders]);

  const processOrders = useCallback(
    (list: OrderItem[]) => {
      let result = [...list];

      if (searchTerm.trim()) {
        const lowerSearch = searchTerm.toLowerCase();
        result = result.filter(
          (order) =>
            order.displayId.toLowerCase().includes(lowerSearch) ||
            (order.suppliers?.name || '').toLowerCase().includes(lowerSearch)
        );
      }

      if (selectedSupplierFilter !== 'all') {
        result = result.filter((order) => order.suppliers?.name === selectedSupplierFilter);
      }

      if (startDateFilter) {
        result = result.filter(
          (order) => getLocalDateString(order.issue_date || order.created_at || '') >= startDateFilter
        );
      }
      if (endDateFilter) {
        result = result.filter(
          (order) => getLocalDateString(order.issue_date || order.created_at || '') <= endDateFilter
        );
      }

      result.sort((a, b) => {
        if (sortBy === 'urgency') {
          const getDueDate = (order: OrderItem) => {
            const issueDateObj = new Date(order.issue_date || order.created_at || '');
            return issueDateObj.getTime() + (order.credit_days || 0) * 24 * 60 * 60 * 1000;
          };
          return getDueDate(a) - getDueDate(b);
        }
        if (sortBy === 'number_asc') return (a.sequence_number || 0) - (b.sequence_number || 0);
        if (sortBy === 'number_desc') return (b.sequence_number || 0) - (a.sequence_number || 0);
        if (sortBy === 'value_desc') {
          const valA = a.currency === 'VES' ? a.totalAmount / (a.exchange_rate || 1) : a.totalAmount;
          const valB = b.currency === 'VES' ? b.totalAmount / (b.exchange_rate || 1) : b.totalAmount;
          return valB - valA;
        }
        return new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime();
      });

      return result;
    },
    [searchTerm, selectedSupplierFilter, startDateFilter, endDateFilter, sortBy]
  );

  const processedPending = useMemo(() => processOrders(pendingOrders), [processOrders, pendingOrders]);
  const processedPaid = useMemo(() => processOrders(paidOrders), [processOrders, paidOrders]);

  const processedPrepagoOrders = useMemo(() => {
    let result = [...pendingOrders];

    if (prepagoSupplier !== 'all') {
      result = result.filter((order) => order.suppliers?.name === prepagoSupplier);
    }

    if (prepagoStartDate) {
      result = result.filter(
        (order) => getLocalDateString(order.issue_date || order.created_at || '') >= prepagoStartDate
      );
    }
    if (prepagoEndDate) {
      result = result.filter(
        (order) => getLocalDateString(order.issue_date || order.created_at || '') <= prepagoEndDate
      );
    }

    if (prepagoSearchFact.trim()) {
      const lower = prepagoSearchFact.toLowerCase();
      result = result.filter(
        (order) =>
          order.displayId.toLowerCase().includes(lower) || (order.observations || '').toLowerCase().includes(lower)
      );
    }

    result.sort((a, b) => {
      if (prepagoSort === 'urgency') {
        const getDueDate = (order: OrderItem) => {
          const issueDateObj = new Date(order.issue_date || order.created_at || '');
          return issueDateObj.getTime() + (order.credit_days || 0) * 24 * 60 * 60 * 1000;
        };
        return getDueDate(a) - getDueDate(b);
      }
      if (prepagoSort === 'amount_desc') {
        const valA = a.currency === 'VES' ? a.totalAmount / (a.exchange_rate || 1) : a.totalAmount;
        const valB = b.currency === 'VES' ? b.totalAmount / (b.exchange_rate || 1) : b.totalAmount;
        return valB - valA;
      }
      if (prepagoSort === 'number_asc') return (a.sequence_number || 0) - (b.sequence_number || 0);
      if (prepagoSort === 'number_desc') return (b.sequence_number || 0) - (a.sequence_number || 0);
      return (a.sequence_number || 0) - (b.sequence_number || 0);
    });

    return result;
  }, [pendingOrders, prepagoSort, prepagoSupplier, prepagoStartDate, prepagoEndDate, prepagoSearchFact]);

  const handleOpenBatchSimulatedDialog = useCallback(() => {
    const count = selectedOrderIdsForBatch.length > 0 ? selectedOrderIdsForBatch.length : processedPending.length;
    setBatchSimulatedNotes(`[PAGO TRANSITORIO MASIVO POR SISTEMA - MÓDULO CXP EN DESARROLLO] (${count} documentos)`);
    setIsBatchSimulatedDialogOpen(true);
  }, [selectedOrderIdsForBatch.length, processedPending.length]);

  const handleToggleSelectOrderForBatch = useCallback((id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSelectedOrderIdsForBatch((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, []);

  const handleSelectAllPendingForBatch = useCallback(() => {
    if (selectedOrderIdsForBatch.length === processedPending.length) {
      setSelectedOrderIdsForBatch([]);
    } else {
      setSelectedOrderIdsForBatch(processedPending.map((o) => o.id));
    }
  }, [selectedOrderIdsForBatch.length, processedPending]);

  const handleExecuteBatchSimulatedPayment = useCallback(async () => {
    const targetIds =
      selectedOrderIdsForBatch.length > 0 ? selectedOrderIdsForBatch : processedPending.map((o) => o.id);

    if (targetIds.length === 0) {
      showError('No hay órdenes seleccionadas para procesar.');
      return;
    }

    setIsSubmittingBatch(true);
    const toastId = showLoading(`Procesando ${targetIds.length} pago(s) transitorio(s)...`);

    try {
      const ordersToPay = pendingOrders.filter((o) => targetIds.includes(o.id));
      let successCount = 0;

      for (const order of ordersToPay) {
        const currentPaid = order.paid_amount || 0;
        const remaining = Number((order.totalAmount - currentPaid).toFixed(2));
        const tableName = order.type === 'purchase_order' ? 'purchase_orders' : 'service_orders';

        const { error: updateError } = await supabase
          .from(tableName)
          .update({ paid_amount: order.totalAmount, status: 'Paid' })
          .eq('id', order.id);

        if (updateError) {
          console.error(`Error actualizando orden ${order.displayId}:`, updateError);
          continue;
        }

        await supabase.from('payment_transactions').insert({
          order_id: order.id,
          order_type: order.type,
          amount: remaining > 0 ? remaining : order.totalAmount,
          currency: order.currency,
          exchange_rate: order.exchange_rate,
          converted_amount: remaining > 0 ? remaining : order.totalAmount,
          registered_by: session?.user?.id || null,
          previous_paid: currentPaid,
          new_paid: order.totalAmount,
          notes: batchSimulatedNotes.trim() || '[PAGO TRANSITORIO MASIVO POR SISTEMA - MÓDULO CXP EN DESARROLLO]',
        });

        successCount++;
      }

      showSuccess(`¡Procesadas exitosamente ${successCount} órdenes como Pago Transitorio por Sistema!`);
      queryClient.invalidateQueries({ queryKey: ['creditOrdersDashboardFull'] });
      queryClient.invalidateQueries({ queryKey: ['paymentTransactionsKardex'] });
      setIsBatchSimulatedDialogOpen(false);
      setSelectedOrderIdsForBatch([]);
    } catch (err) {
      console.error('Error executing batch simulated payment:', err);
      showError('Ocurrió un error al procesar el lote de pagos simulados.');
    } finally {
      dismissToast(toastId);
      setIsSubmittingBatch(false);
    }
  }, [selectedOrderIdsForBatch, processedPending, pendingOrders, session?.user?.id, batchSimulatedNotes, queryClient]);

  const handleExportKardexXLSX = useCallback(() => exportKardexXLSX(filteredKardex), [filteredKardex]);
  const handleExportKardexPDF = useCallback(
    () =>
      exportKardexPDF(filteredKardex, {
        startDateFilter,
        endDateFilter,
        selectedSupplierFilter,
        searchTerm,
      }),
    [filteredKardex, startDateFilter, endDateFilter, selectedSupplierFilter, searchTerm]
  );
  const handleExportPrepagoXLSX = useCallback(() => exportPrepagoXLSX(processedPrepagoOrders), [processedPrepagoOrders]);
  const handleExportPrepagoPDF = useCallback(
    () =>
      exportPrepagoPDF(processedPrepagoOrders, {
        prepagoStartDate,
        prepagoEndDate,
        prepagoSupplier,
        prepagoSort,
      }),
    [processedPrepagoOrders, prepagoStartDate, prepagoEndDate, prepagoSupplier, prepagoSort]
  );

  return {
    isAdmin,
    isLoading,
    isError,
    refetch,
    isLoadingKardex,
    isErrorKardex,
    refetchKardex,
    searchTerm,
    setSearchTerm,
    sortBy,
    setSortBy,
    selectedSupplierFilter,
    setSelectedSupplierFilter,
    startDateFilter,
    setStartDateFilter,
    endDateFilter,
    setEndDateFilter,
    frequentSuppliers,
    pendingOrders,
    processedPending,
    processedPaid,
    filteredKardex,
    // abono dialog
    isAbonoDialogOpen,
    setIsAbonoDialogOpen,
    selectedOrderForAbono,
    abonoAmount,
    setAbonoAmount,
    abonoCurrency,
    setAbonoCurrency,
    abonoExchangeRate,
    setAbonoExchangeRate,
    orderCurrencyDailyRate,
    isSubmittingAbono,
    convertedAbonoPreview,
    handleOpenAbonoDialog,
    handleRegisterAbono,
    // simulated dialogs
    isSimulatedDialogOpen,
    setIsSimulatedDialogOpen,
    selectedOrderForSimulated,
    simulatedNotes,
    setSimulatedNotes,
    isSubmittingSimulated,
    handleOpenSimulatedDialog,
    handleExecuteSimulatedPayment,
    isBatchSimulatedDialogOpen,
    setIsBatchSimulatedDialogOpen,
    selectedOrderIdsForBatch,
    batchSimulatedNotes,
    setBatchSimulatedNotes,
    isSubmittingBatch,
    handleOpenBatchSimulatedDialog,
    handleToggleSelectOrderForBatch,
    handleSelectAllPendingForBatch,
    handleExecuteBatchSimulatedPayment,
    // prepago dialog
    isPrepagoDialogOpen,
    setIsPrepagoDialogOpen,
    prepagoSort,
    setPrepagoSort,
    prepagoSupplier,
    setPrepagoSupplier,
    prepagoStartDate,
    setPrepagoStartDate,
    prepagoEndDate,
    setPrepagoEndDate,
    prepagoSearchFact,
    setPrepagoSearchFact,
    processedPrepagoOrders,
    handleExportKardexXLSX,
    handleExportKardexPDF,
    handleExportPrepagoXLSX,
    handleExportPrepagoPDF,
  };
}
