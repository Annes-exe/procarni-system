import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useSession } from '@/components/SessionContextProvider';
import { useShoppingCart } from '@/context/ShoppingCartContext';
import { calculateTotals } from '@/utils/calculations';
import { ArrowLeft, Loader2, Info, ShoppingCart, PlusCircle } from 'lucide-react';
import { showError, showSuccess, showSupplierAlert, dismissToast } from '@/utils/toast';
import { searchSuppliers, searchCompanies, searchMaterialsBySupplier, getSupplierDetails, updateQuoteRequestStatus, getAllUnits, createSupplierMaterialRelation, searchMaterials } from '@/integrations/supabase/data';
import { purchaseOrderService } from '@/services/purchaseOrderService';
import { purchaseReminderService } from '@/integrations/supabase/services/purchaseReminderService';
import { UnitOfMeasure } from '@/integrations/supabase/services/unitService';
import { Material, PurchaseOrderItem, PurchaseReminderItem } from '@/integrations/supabase/types';


import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import PurchaseOrderItemsTable from '@/components/PurchaseOrderItemsTable';
import PurchaseOrderDetailsForm from '@/components/PurchaseOrderDetailsForm';
import { format } from 'date-fns';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import SupplierCreationDialog from '@/components/SupplierCreationDialog';
import MaterialCreationDialog from '@/components/MaterialCreationDialog';


interface Company {
  id: string;
  name: string;
  rif: string;
}


interface Supplier {
  id: string;
  name: string;
}

const GeneratePurchaseOrder = () => {
  const { session, profile, userName } = useSession();
  const queryClient = useQueryClient();
  const { items, addItem, addItems, duplicateItem, updateItem, removeItem, clearCart } = useShoppingCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const duplicateFrom = searchParams.get('duplicateFrom');

  const [companyId, setCompanyId] = React.useState<string>('');
  const [companyName, setCompanyName] = React.useState<string>('');
  const [supplierId, setSupplierId] = React.useState<string>('');
  const [supplierName, setSupplierName] = React.useState<string>('');
  const [baseCurrency, setBaseCurrency] = React.useState<'USD' | 'EUR'>('USD');
  const [currency, setCurrency] = React.useState<'USD' | 'VES' | 'EUR'>('USD');
  const [exchangeRate, setExchangeRate] = React.useState<number | undefined>(undefined);
  const [serviceOrderId, setServiceOrderId] = React.useState<string | null>(null);
  const [issueDate, setIssueDate] = React.useState<Date | undefined>(new Date());
  const [deliveryDate, setDeliveryDate] = React.useState<Date | undefined>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  });
  const [paymentTerms, setPaymentTerms] = React.useState<'Contado' | 'Crédito' | 'Otro'>('Contado');
  const [customPaymentTerms, setCustomPaymentTerms] = React.useState<string>('');
  const [creditDays, setCreditDays] = React.useState<number>(0);
  const [observations, setObservations] = React.useState<string>('');
  const [requisitionNumber, setRequisitionNumber] = React.useState<string>('');

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isReminderDialogOpen, setIsReminderDialogOpen] = React.useState(false);
  const [isAddSupplierDialogOpen, setIsAddSupplierDialogOpen] = React.useState(false);
  const [isAddMaterialDialogOpen, setIsAddMaterialDialogOpen] = React.useState(false);

  const { data: units = [], isLoading: isLoadingUnits } = useQuery({
    queryKey: ['units_of_measure'],
    queryFn: getAllUnits,
  });

  const userId = session?.user?.id;
  const userEmail = session?.user?.email;

  const quoteRequest = location.state?.quoteRequest;
  const supplierData = location.state?.supplier;
  const materialData = location.state?.material;
  const suggestedItems = location.state?.suggestedItems;

  React.useEffect(() => {
    const loadQuoteRequestItems = async () => {
      // 1. Handle Quote Request
      if (quoteRequest) {
        setCompanyId(quoteRequest.company_id);
        setCompanyName(quoteRequest.companies?.name || '');
        setSupplierId(quoteRequest.supplier_id);
        setSupplierName(quoteRequest.suppliers?.name || '');
        const qrCurrency = quoteRequest.currency as 'USD' | 'VES' | 'EUR';
        setCurrency(qrCurrency);
        if (qrCurrency === 'EUR') setBaseCurrency('EUR');
        else setBaseCurrency('USD');
        setExchangeRate(quoteRequest.exchange_rate || undefined);
        setObservations(`Generado desde Solicitud de Cotización: ${quoteRequest.id.substring(0, 8)}`);

        clearCart();

        const supplierIdForSearch = quoteRequest.supplier_id;

        for (const item of quoteRequest.quote_request_items) {
          const materialName = item.materials?.name || item.material_name || item.description || 'Material sin nombre';
          let materialId: string | undefined = item.material_id || undefined;
          let supplierCode: string = '';
          let isExempt: boolean = item.is_exempt || false;
          let unitId: string | undefined = item.unit_id || item.materials?.unit_id || undefined;

          if (supplierIdForSearch) {
            try {
              const associatedMaterials = await searchMaterialsBySupplier(supplierIdForSearch, materialName);
              const exactMatch = associatedMaterials.find(m => m.name.toLowerCase() === materialName.toLowerCase());

              if (exactMatch) {
                materialId = exactMatch.id;
                supplierCode = exactMatch.code || '';
                isExempt = exactMatch.is_exempt || false;
                if (!unitId && exactMatch.unit_id) {
                  unitId = exactMatch.unit_id;
                }
              }
            } catch (e) {
              console.error("Error searching material ID during QR conversion:", e);
            }
          }

          addItem({
            material_id: materialId,
            material_name: materialName,
            supplier_code: supplierCode,
            quantity: item.quantity,
            unit_price: 0,
            tax_rate: 0.16,
            is_exempt: isExempt,
            unit: item.unit || (units[0]?.name || ''),
            unit_id: unitId || ((units as UnitOfMeasure[]).find((u) => u.name === item.unit)?.id || undefined),
            description: item.description || '',
            sales_percentage: 0,
            discount_percentage: 0,
          });
        }
      }
      // 2. Handle Service Order Items
      else if (location.state?.serviceOrderItems && location.state?.serviceOrder) {
        const { serviceOrder, serviceOrderItems, supplier } = location.state;

        setCompanyId(serviceOrder.company_id);
        setCompanyName(serviceOrder.companies?.name || '');
        setServiceOrderId(serviceOrder.id);

        if (supplier) {
          setSupplierId(supplier.id);
          setSupplierName(supplier.name);
        }

        const soCurrency = serviceOrder.currency as 'USD' | 'VES' | 'EUR' || 'USD';
        setCurrency(soCurrency);
        setBaseCurrency((serviceOrder.base_currency as 'USD' | 'EUR') || (soCurrency === 'EUR' ? 'EUR' : 'USD'));
        setObservations(`Generado desde Orden de Servicio #${serviceOrder.sequence_number || serviceOrder.id.substring(0, 8)}`);

        clearCart();

        for (const item of serviceOrderItems) {
          const materialName = item.materials?.name || item.material_name || item.description || 'Material sin nombre';

          addItem({
            material_id: item.material_id,
            material_name: materialName,
            supplier_code: item.supplier_code || '',
            quantity: item.quantity || 0,
            unit_price: item.unit_price || 0,
            tax_rate: item.tax_rate || 0.16,
            is_exempt: item.is_exempt || false,
            unit: item.unit || 'UND',
            description: item.description || '',
            sales_percentage: item.sales_percentage || 0,
            discount_percentage: item.discount_percentage || 0,
          });
        }
      }
      // 3. Handle PO Duplication
      else if (duplicateFrom) {
        try {
          interface DuplicatedOrderTemplate {
            company_id?: string | null;
            company?: { id?: string; name?: string } | null;
            companies?: { name?: string } | null;
            supplier_id?: string | null;
            supplier?: { id?: string; name?: string } | null;
            suppliers?: { name?: string } | null;
            currency?: 'VES' | 'USD' | 'EUR';
            base_currency?: 'USD' | 'EUR';
            exchange_rate?: number | null;
            payment_terms?: 'Contado' | 'Crédito' | 'Otro';
            custom_payment_terms?: string | null;
            credit_days?: number | null;
            sequence_number?: number | null;
            id: string;
            purchase_order_items?: Array<Partial<PurchaseOrderItem> & { materials?: { name?: string | null } | null }>;
          }
          const order = (await purchaseOrderService.getById(duplicateFrom)) as unknown as DuplicatedOrderTemplate | null;
          if (order) {
            setCompanyId(order.company_id || order.company?.id || '');
            setCompanyName(order.companies?.name || order.company?.name || '');
            setSupplierId(order.supplier_id || order.supplier?.id || '');
            setSupplierName(order.suppliers?.name || order.supplier?.name || '');
            setCurrency(order.currency || 'VES');
            setBaseCurrency(order.base_currency || (order.currency === 'EUR' ? 'EUR' : 'USD'));
            setExchangeRate(order.exchange_rate || undefined);
            setPaymentTerms(order.payment_terms || 'Contado');
            setCustomPaymentTerms(order.custom_payment_terms || '');
            setCreditDays(order.credit_days || 0);
            setObservations(`Duplicado de Orden de Compra: ${order.sequence_number || order.id.substring(0, 8)}`);

            clearCart();

            if (order.purchase_order_items && order.purchase_order_items.length > 0) {
              order.purchase_order_items.forEach((item) => {
                addItem({
                  material_id: item.material_id || undefined,
                  material_name: item.material_name || item.materials?.name || 'Material sin nombre',
                  supplier_code: item.supplier_code || '',
                  quantity: item.quantity || 0,
                  unit_price: item.unit_price || 0,
                  tax_rate: item.tax_rate ?? 0.16,
                  is_exempt: !!item.is_exempt,
                  unit: item.unit || (units[0]?.name || ''),
                  unit_id: item.unit_id || undefined,
                  description: item.description || '',
                  sales_percentage: item.sales_percentage || 0,
                  discount_percentage: item.discount_percentage || 0,
                });
              });
            }
            showSuccess('Plantilla de Orden de Compra cargada.');
          }
        } catch (e) {
          console.error("Error loading PO duplication template:", e);
          showError("Error al duplicar la orden de compra.");
        }
      }
      // 4. Handle Suggested Purchase Order Items from Supplier Profile
      else if (location.state?.suggestedItems && location.state?.suggestedItems.length > 0) {
        if (supplierData) {
          setSupplierId(supplierData.id);
          setSupplierName(supplierData.name);
        }

        setCompanyId("b090f2e9-b6b9-41c2-a542-4a696ecd7c73");
        setCompanyName("PRODUCTOS ALIMENTICIOS MONTANO ANTILIA, C.A");
        setObservations("Generada a partir de sugeridos de compra frecuente.");

        clearCart();

        interface SuggestedOrderItem {
          material_id?: string;
          material_name?: string;
          unit_id?: string;
          unit?: string;
          quantity?: number;
          unit_price?: number;
          is_exempt?: boolean;
        }
        (location.state.suggestedItems as SuggestedOrderItem[]).forEach((item) => {
          addItem({
            material_id: item.material_id,
            material_name: item.material_name,
            supplier_code: item.supplier_code || '',
            quantity: 1, // default quantity
            unit_price: item.unit_price || 0,
            tax_rate: item.tax_rate ?? 0.16,
            is_exempt: !!item.is_exempt,
            unit: item.unit || (units[0]?.name || 'UND'),
            unit_id: item.unit_id || undefined,
            description: item.description || '',
            sales_percentage: 0,
            discount_percentage: 0,
          });
        });
        showSuccess('Ítems sugeridos frecuentes precargados.');
      }
      // 5. Handle Direct Navigation from Purchase Reminder
      else if (location.state?.fromReminder) {
        const reminder = location.state.fromReminder;
        if (reminder.supplier_id || reminder.suppliers) {
          setSupplierId(reminder.supplier_id || reminder.suppliers?.id || '');
          setSupplierName(reminder.suppliers?.name || '');
        }
        if (reminder.currency) {
          setCurrency(reminder.currency);
          if (reminder.currency === 'EUR') setBaseCurrency('EUR');
          else setBaseCurrency('USD');
        }
        setObservations(`Generado desde recordatorio: "${reminder.title}"`);

        clearCart();

        if (Array.isArray(reminder.items) && reminder.items.length > 0) {
          reminder.items.forEach((item: PurchaseReminderItem) => {
            const unitObj = (units as UnitOfMeasure[]).find((u) => u.id === item.unit_id || u.name?.toLowerCase() === item.unit_name?.toLowerCase());
            addItem({
              material_id: item.material_id || undefined,
              material_name: item.material_name || reminder.title,
              supplier_code: '',
              quantity: item.quantity || 1,
              unit_price: item.estimated_price || 0,
              tax_rate: 0.16,
              is_exempt: false,
              unit: item.unit_name || unitObj?.name || (units[0]?.name || 'UND'),
              unit_id: item.unit_id || unitObj?.id || undefined,
              description: reminder.description || `Recordatorio: ${reminder.title}`,
              sales_percentage: 0,
              discount_percentage: 0,
            });
          });
        } else if (reminder.material_name || reminder.material_id) {
          addItem({
            material_id: reminder.material_id || undefined,
            material_name: reminder.material_name || reminder.title,
            supplier_code: '',
            quantity: reminder.quantity || 1,
            unit_price: reminder.estimated_price || 0,
            tax_rate: 0.16,
            is_exempt: false,
            unit: reminder.unit_name || reminder.units_of_measure?.name || (units[0]?.name || 'UND'),
            unit_id: reminder.unit_id || undefined,
            description: reminder.description || `Recordatorio: ${reminder.title}`,
            sales_percentage: 0,
            discount_percentage: 0,
          });
        }
        showSuccess(`Datos precargados desde el recordatorio: "${reminder.title}"`);
      }
    };

    loadQuoteRequestItems();
  }, [quoteRequest, location.state, duplicateFrom, units]);

  // Default Company Effect
  React.useEffect(() => {
    // Si no hay empresa seleccionada y no venimos de una solicitud de cotización o servicio
    if (!companyId && !quoteRequest && !location.state?.serviceOrder && !location.state?.suggestedItems) {
      setCompanyId("b090f2e9-b6b9-41c2-a542-4a696ecd7c73");
      setCompanyName("PRODUCTOS ALIMENTICIOS MONTANO ANTILIA, C.A");
    }
  }, [location.state?.suggestedItems]);

  // Ensure at least one item on mount if cart is empty
  React.useEffect(() => {
    if (items.length === 0 && !quoteRequest && !location.state?.serviceOrder && !location.state?.material && !duplicateFrom && !location.state?.suggestedItems) {
      handleAddItem();
    }
  }, [duplicateFrom, location.state?.suggestedItems]);

  React.useEffect(() => {
    if (supplierData) {
      setSupplierId(supplierData.id);
      setSupplierName(supplierData.name);
    }
  }, [supplierData]);

  React.useEffect(() => {
    if (materialData) {
      // Clear cart to avoid accumulating materials from previous imports
      clearCart();

      const loadMaterialData = async () => {
        let matId = materialData.id;
        let matName = materialData.name;
        let matUnit = materialData.unit;
        let matUnitId = materialData.unit_id;
        let matExempt = materialData.is_exempt || false;
        let matSpec = materialData.specification || '';

        // If no ID was provided (e.g. from matched_materials_sample), search by name
        if (!matId && matName) {
          try {
            const found = await searchMaterials(matName);
            const exact = found.find((m) => m.name.toLowerCase() === matName.toLowerCase()) || found[0];
            if (exact) {
              matId = exact.id;
              matName = exact.name;
              matUnit = exact.unit;
              matUnitId = exact.unit_id;
              matExempt = exact.is_exempt || false;
            }
          } catch (e) {
            console.error("Error finding material by name:", e);
          }
        }

        const matchedUnit = (units as UnitOfMeasure[]).find((u) => u.id === matUnitId);
        addItem({
          material_id: matId,
          material_name: matName,
          supplier_code: '',
          quantity: 0,
          unit_price: 0,
          tax_rate: 0.16,
          is_exempt: matExempt,
          unit: matchedUnit ? matchedUnit.name : (matUnit || (units[0]?.name || '')),
          unit_id: matUnitId || (matchedUnit?.id || undefined),
          description: matSpec,
          sales_percentage: 0,
          discount_percentage: 0,
        });
      };

      loadMaterialData();
    }
  }, [materialData, units]);

  const { data: supplierDetails } = useQuery({
    queryKey: ['supplierDetails', supplierId],
    queryFn: () => getSupplierDetails(supplierId),
    enabled: !!supplierId,
  });

  React.useEffect(() => {
    if (supplierDetails) {
      const terms = supplierDetails.payment_terms as 'Contado' | 'Crédito' | 'Otro';
      setPaymentTerms(terms);
      setCustomPaymentTerms(supplierDetails.custom_payment_terms || '');
      setCreditDays(supplierDetails.credit_days || 0);

      if (supplierDetails.alert_comment) {
        showSupplierAlert(supplierDetails.alert_comment);
      } else {
        dismissToast("supplier-alert");
      }
    } else {
      dismissToast("supplier-alert");
      setPaymentTerms('Contado');
      setCustomPaymentTerms('');
      setCreditDays(0);
    }
  }, [supplierDetails]);

  const handleMaterialSelect = (index: number, material: Partial<Material> & { id: string; name: string; specification?: string }) => {
    const matchedUnit = (units as UnitOfMeasure[]).find((u) => u.id === material.unit_id || u.name?.toUpperCase() === material.unit?.toUpperCase());

    updateItem(index, {
      material_id: material.id,
      material_name: material.name,
      supplier_code: material.code || '',
      unit: matchedUnit ? matchedUnit.name : (material.unit || (units[0]?.name || '')),
      unit_id: matchedUnit ? matchedUnit.id : (material.unit_id || null),
      is_exempt: material.is_exempt || false,
      description: material.specification || '',
      category: material.category,
    });
  };

  const handleAddItem = () => {
    addItem({
      material_id: undefined,
      material_name: '',
      supplier_code: '',
      quantity: 0,
      unit_price: 0,
      tax_rate: 0.16,
      is_exempt: false,
      unit: units[0]?.name || '',
      description: '',
      sales_percentage: 0,
      discount_percentage: 0,
    });
  };

  const handleItemChange = (index: number, field: keyof typeof items[0], value: typeof items[0][keyof typeof items[0]]) => {
    updateItem(index, { [field]: value });
  };

  const handleRemoveItem = (index: number) => {
    removeItem(index);
  };

  const handleCompanySelect = (company: Company) => {
    setCompanyId(company.id);
    setCompanyName(company.name);
  };

  const handleSupplierSelect = (supplier: { id: string; name: string }) => {
    setSupplierId(supplier.id);
    setSupplierName(supplier.name);
  };

  const handleInvoiceHeaderDetected = (header: { supplierName?: string; rif?: string; invoiceNumber?: string; issueDate?: string }) => {
    if (header.issueDate) {
      try {
        const parsedDate = new Date(header.issueDate + 'T12:00:00');
        if (!isNaN(parsedDate.getTime())) {
          setIssueDate(parsedDate);
        }
      } catch (e) {
        console.error('Error parsing invoice date:', e);
      }
    }
    if (header.invoiceNumber) {
      setObservations(prev => {
        const invTag = `Factura #${header.invoiceNumber}`;
        if (prev && !prev.includes(header.invoiceNumber)) {
          return `${prev} | ${invTag}`;
        }
        return prev || invTag;
      });
    }
  };

  const handleSupplierSelectedFromScanner = (supplier: { id: string; name: string; rif?: string }) => {
    setSupplierId(supplier.id);
    setSupplierName(supplier.name);
  };

  const handleSupplierCreated = (supplier: Supplier) => {
    setSupplierId(supplier.id);
    setSupplierName(supplier.name);
    clearCart();
  };

  const handleMaterialCreated = (_material: Material) => {
    // Optionally trigger a refresh or select the new material
    // For now, simpler to just let them search it or if we knew which row triggered it, auto-fill.
  };

  const totals = calculateTotals(items);

  const totalReference = React.useMemo(() => {
    if (!exchangeRate || exchangeRate <= 0) return null;

    if (currency === 'VES') {
      const value = (totals.total / exchangeRate).toFixed(2);
      return {
        label: `Ref. ${baseCurrency}`,
        value
      };
    } else {
      const value = (totals.total * exchangeRate).toFixed(2);
      return {
        label: 'Equivalente VES',
        value
      };
    }
  }, [currency, baseCurrency, exchangeRate, totals.total]);

  const handleSubmit = async () => {
    if (!userId) {
      showError('Usuario no autenticado.');
      return;
    }
    if (!companyId) {
      showError('Por favor, selecciona una empresa de origen.');
      return;
    }
    if (!supplierId) {
      showError('Por favor, selecciona un proveedor.');
      return;
    }
    if (!exchangeRate || exchangeRate <= 0) {
      showError(`La tasa de cambio es requerida y debe ser mayor que cero.`);
      return;
    }

    const invalidItem = items.find(item =>
      !item.material_id ||
      !item.material_name ||
      item.quantity <= 0 ||
      item.unit_price <= 0
    );

    if (items.length === 0) {
      showError('Por favor, añade al menos un ítem a la orden.');
      return;
    }

    if (invalidItem) {
      let specificError = 'Por favor, revisa los ítems: ';
      if (!invalidItem.material_id) {
        specificError += `El material "${invalidItem.material_name || 'Nuevo Ítem'}" no ha sido seleccionado correctamente (falta ID).`;
      } else if (invalidItem.quantity <= 0) {
        specificError += `La cantidad del material "${invalidItem.material_name}" debe ser mayor a cero.`;
      } else if (invalidItem.unit_price <= 0) {
        specificError += `El precio unitario del material "${invalidItem.material_name}" debe ser mayor a cero.`;
      }
      showError(specificError);
      return;
    }

    if (paymentTerms === 'Otro' && (!customPaymentTerms || customPaymentTerms.trim() === '')) {
      showError('Debe especificar los términos de pago personalizados.');
      return;
    }
    if (paymentTerms === 'Crédito' && (creditDays === undefined || creditDays <= 0)) {
      showError('Debe especificar los días de crédito.');
      return;
    }
    if (!deliveryDate) {
      showError('Debe seleccionar una fecha de entrega.');
      return;
    }
    if (!issueDate) {
      showError('Debe seleccionar una fecha de emisión.');
      return;
    }
    if (deliveryDate < issueDate) {
      showError('La fecha de entrega no puede ser anterior a la fecha de emisión.');
      return;
    }

    // Open reminder dialog before proceeding
    setIsReminderDialogOpen(true);
  };

  const confirmSubmit = async () => {
    setIsReminderDialogOpen(false);
    const creatorName = userName || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim() || profile?.username || session?.user?.user_metadata?.full_name || userEmail?.split('@')[0] || 'Sistema';
    const orderData = {
      supplier_id: supplierId,
      company_id: companyId,
      base_currency: baseCurrency,
      currency,
      exchange_rate: exchangeRate,
      status: 'Draft',
      created_by: creatorName,
      user_id: userId,
      issue_date: issueDate ? format(issueDate, 'yyyy-MM-dd') : undefined,
      delivery_date: deliveryDate ? format(deliveryDate, 'yyyy-MM-dd') : undefined,
      payment_terms: paymentTerms,
      custom_payment_terms: paymentTerms === 'Otro' ? customPaymentTerms : null,
      credit_days: paymentTerms === 'Crédito' ? creditDays : 0,
      observations: observations || null,
      requisition_number: requisitionNumber || null,
      quote_request_id: quoteRequest?.id || null,
      service_order_id: serviceOrderId || null,
    };

    const createdOrder = await purchaseOrderService.create(
      orderData as unknown as Parameters<typeof purchaseOrderService.create>[0],
      items as unknown as Parameters<typeof purchaseOrderService.create>[1]
    );

    if (createdOrder) {
      // Auto-associate any new materials with the supplier in the background
      if (userId && supplierId) {
        items.forEach(async (item) => {
          if (item.material_id && item.unit_id) {
            try {
              await createSupplierMaterialRelation({
                supplier_id: supplierId,
                material_id: item.material_id,
                unit_id: item.unit_id,
                user_id: userId,
              });
            } catch (e) {
              // Ignore if already associated
            }
          }
        });
      }

      if (quoteRequest?.id) {
        const updatedQR = await updateQuoteRequestStatus(quoteRequest.id, 'Approved');

        if (updatedQR) {
          console.log(`Quote Request ${quoteRequest.id} approved successfully.`);
        } else {
          showError('Advertencia: No se pudo actualizar el estado de la Solicitud de Cotización de origen.');
        }
      }

      // Link and complete Reminder if PO was generated from one
      if (location.state?.fromReminder?.id) {
        try {
          await purchaseReminderService.linkPurchaseOrder(location.state.fromReminder.id, createdOrder.id);
          queryClient.invalidateQueries({ queryKey: ['purchase_reminders'] });
        } catch (e) {
          console.error("Error linking purchase reminder:", e);
        }
      }

      // Invalidate relevant query caches so item profile reflects new purchase data
      queryClient.invalidateQueries({ queryKey: ['priceHistory'] });
      queryClient.invalidateQueries({ queryKey: ['materialDetail'] });
      queryClient.invalidateQueries({ queryKey: ['materialPriceHistoryForWarning'] });
      queryClient.invalidateQueries({ queryKey: ['materialPOs'] });
      queryClient.invalidateQueries({ queryKey: ['purchaseOrders'] });

      showSuccess('Orden de compra creada exitosamente.');
      clearCart();
      setCompanyId('');
      setCompanyName('');
      setSupplierId('');
      setSupplierName('');
      setExchangeRate(undefined);
      setIssueDate(new Date());
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setDeliveryDate(tomorrow);
      setPaymentTerms('Contado');
      setCustomPaymentTerms('');
      setCreditDays(0);
      setObservations('');
      setRequisitionNumber('');

      // Redirect to details after success - Corrected path
      navigate(`/purchase-orders/${createdOrder.id}`);
    }
    setIsSubmitting(false);
  };

  // Shared Styles
  const microLabelClass = "text-[10px] uppercase tracking-wider font-semibold text-gray-500 mb-1.5 block";

  return (
    <div className="container mx-auto p-4 pb-24 relative min-h-screen">

      {/* 1. STICKY ACTION BAR */}
      <div className="relative md:sticky md:top-0 z-20 backdrop-blur-md bg-white/90 border-b border-gray-200 pb-3 pt-4 mb-6 -mx-4 px-4 shadow-sm flex justify-between items-center transition-all duration-200">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="text-gray-400 hover:text-procarni-dark hover:bg-gray-100 rounded-full h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-procarni-dark tracking-tight">Generar Orden</h1>
            <p className="text-[11px] text-gray-500 font-medium">Nueva Solicitud de Compra</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !userId || !companyId || !deliveryDate || items.length === 0}
            className="bg-procarni-primary hover:bg-red-800 text-white font-semibold shadow-sm hover:shadow-md transition-all active:scale-95"
          >
            {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : 'Guardar Orden'}
          </Button>
        </div>
      </div>

      <Card className="mb-6 border-gray-200 shadow-sm overflow-visible">
        <CardHeader className="bg-gray-50/50 pb-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <CardTitle className="text-sm font-bold uppercase tracking-wide text-gray-800 flex items-center">
              Información General
            </CardTitle>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Info className="h-4 w-4" />
              <span>Detalles de la orden</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 md:p-8">

          {/* 3. DETAILS FORM */}
          <PurchaseOrderDetailsForm
            companyId={companyId}
            companyName={companyName}
            supplierId={supplierId}
            supplierName={supplierName}
            baseCurrency={baseCurrency}
            currency={currency}
            exchangeRate={exchangeRate}
            issueDate={issueDate}
            deliveryDate={deliveryDate}
            paymentTerms={paymentTerms}
            customPaymentTerms={customPaymentTerms}
            creditDays={creditDays}
            observations={observations}
            requisitionNumber={requisitionNumber}
            onCompanySelect={handleCompanySelect}
            onBaseCurrencyChange={setBaseCurrency}
            onCurrencyChange={setCurrency}
            onExchangeRateChange={setExchangeRate}
            onIssueDateChange={setIssueDate}
            onDeliveryDateChange={setDeliveryDate}
            onPaymentTermsChange={setPaymentTerms}
            onCustomPaymentTermsChange={setCustomPaymentTerms}
            onCreditDaysChange={setCreditDays}
            onObservationsChange={setObservations}
            onRequisitionNumberChange={setRequisitionNumber}
            onSupplierSelect={handleSupplierSelect}
            onAddNewSupplier={() => setIsAddSupplierDialogOpen(true)}
            disableAutoFetch={!!quoteRequest?.exchange_rate}
          />

        </CardContent>
      </Card>

      <Card className="border-gray-200 shadow-sm overflow-hidden mb-8">
        <CardHeader className="bg-gray-50/50 pb-4 flex flex-row items-center justify-between border-b border-gray-200">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-gray-500 flex items-center">
            <ShoppingCart className="h-4 w-4 mr-2" /> Ítems de la Orden
          </CardTitle>
          <div className="flex gap-2">
            <Button onClick={handleAddItem} variant="secondary" size="sm" className="h-8">
              <PlusCircle className="mr-2 h-3.5 w-3.5" /> Añadir Ítem
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <PurchaseOrderItemsTable
            items={items}
            supplierId={supplierId}
            supplierName={supplierName}
            currency={currency}
            exchangeRate={exchangeRate}
            onAddItem={handleAddItem}
            onAddItems={addItems}
            onDuplicateItem={duplicateItem}
            onRemoveItem={handleRemoveItem}
            onItemChange={handleItemChange}
            onMaterialSelect={handleMaterialSelect}
            onInvoiceHeaderDetected={handleInvoiceHeaderDetected}
            onSupplierSelected={handleSupplierSelectedFromScanner}
            hideHeader={true}
          />
          {items.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400 bg-white">
              <ShoppingCart className="h-12 w-12 mb-3 text-gray-200" />
              <p className="text-sm">No hay ítems agregados a la orden.</p>
              <Button variant="link" onClick={handleAddItem}>Añadir el primero</Button>
            </div>
          )}
        </CardContent>
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/30">

          {/* 5. TOTALS SECTION ("TICKET DE CAJA") */}
          <div className="flex justify-end">
            <div className="w-full max-w-sm bg-gray-50/50 rounded-lg border border-gray-100 p-6 space-y-3">

              {/* 2. Discount */}
              {totals.montoDescuento > 0 && (
                <div className="flex justify-between items-center text-sm text-red-600">
                  <span className="font-medium">Descuento</span>
                  <span className="font-mono">- {currency} {totals.montoDescuento.toFixed(2)}</span>
                </div>
              )}

              {/* 3. Base Imponible (Taxable Amount) */}
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500 font-medium">Base Imponible</span>
                <span className="font-mono text-gray-700">{currency} {totals.baseImponible.toFixed(2)}</span>
              </div>

              {/* 5. Sales Percentage / Margin (montoVenta) */}
              {totals.montoVenta > 0 && (
                <div className="flex justify-between items-center text-sm text-blue-600">
                  <span className="font-medium">% de Venta</span>
                  <span className="font-mono">+ {currency} {totals.montoVenta.toFixed(2)}</span>
                </div>
              )}

              {/* 6. IVA */}
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500 font-medium">Monto IVA (16%)</span>
                <span className="font-mono text-gray-700">+ {currency} {totals.montoIVA.toFixed(2)}</span>
              </div>

              <div className="h-px bg-gray-200 my-2" />

              {/* 6. Total Final */}
              <div className="flex justify-between items-center text-lg">
                <span className="font-bold text-procarni-dark">Total Final</span>
                <span className="font-mono font-bold text-procarni-secondary text-xl">{currency} {totals.total.toFixed(2)}</span>
              </div>

              {totalReference && (
                <div className="flex justify-end pt-1">
                  <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                    {totalReference.label} {Number(totalReference.value).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}
            </div>
          </div>

        </div>
      </Card>

      {/* Mobile Save Button at the Bottom */}
      <div className="block md:hidden mt-6 pb-16 px-1">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !userId || !companyId || !deliveryDate || items.length === 0}
          className="w-full h-12 bg-procarni-primary hover:bg-red-800 text-white font-bold text-sm rounded-2xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <><Loader2 className="h-5 w-5 animate-spin" /> Guardando...</>
          ) : (
            'Guardar Orden'
          )}
        </Button>
      </div>


      <SupplierCreationDialog
        isOpen={isAddSupplierDialogOpen}
        onClose={() => setIsAddSupplierDialogOpen(false)}
        onSupplierCreated={handleSupplierCreated}
      />
      <MaterialCreationDialog
        isOpen={isAddMaterialDialogOpen}
        onClose={() => setIsAddMaterialDialogOpen(false)}
        onMaterialCreated={handleMaterialCreated}
        supplierId={supplierId}
        supplierName={supplierName}
      />

      <AlertDialog open={isReminderDialogOpen} onOpenChange={setIsReminderDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Verificar Moneda</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-gray-600 pt-2">
                <p>
                  ¿Has verificado que la moneda seleccionada (<strong>{currency}</strong>) es la correcta para esta orden de compra?
                </p>
                <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-amber-800 text-xs flex items-start gap-2 animate-in fade-in slide-in-from-top-1">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    <strong>Nota sobre Feriados y Fin de Semana:</strong> En estos días la tasa oficial (BCV) no se suele actualizar. Asegúrate de que la tasa ingresada sea la correcta para el día de la transacción.
                  </p>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Revisar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmSubmit}
              className="bg-procarni-primary hover:bg-procarni-primary/90 text-white"
            >
              Confirmar y Guardar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default GeneratePurchaseOrder;