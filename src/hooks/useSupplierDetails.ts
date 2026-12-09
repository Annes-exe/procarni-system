import { useState, useMemo, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  getSupplierDetails,
  getFichaTecnicaBySupplierAndProduct,
  getFichaTecnicaBySupplierId,
  createSupplier,
  updateSupplier,
  getAllMaterialCategories,
  getLocations,
} from '@/integrations/supabase/data';
import { cleanInvisibleChars } from '@/utils/normalization';
import { useSession } from '@/components/SessionContextProvider';
import { detectLocation } from '@/utils/location-detector';
import { isGenericRif, validateRif } from '@/utils/validators';
import { showError, showSuccess } from '@/utils/toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { purchaseOrderService } from '@/services/purchaseOrderService';
import { serviceOrderService } from '@/services/serviceOrderService';
import { getPriceHistoryBySupplierId } from '@/integrations/supabase/data';
import { FichaTecnica, SupplierMaterialPayload } from '@/integrations/supabase/types';
import { matchesStatusSearch } from '@/utils/statusTranslations';

export interface MaterialAssociation {
  id: string;
  material_id: string;
  unit_id: string | null;
  specification?: string;
  materials: {
    id: string;
    name: string;
    code?: string;
    category?: string;
    unit?: string;
  };
  units_of_measure?: {
    id: string;
    name: string;
  };
  hasFichaResult?: boolean;
  isLoadingFicha?: boolean;
}

export interface SupplierDetailsData {
  id: string;
  code?: string;
  rif: string;
  name: string;
  email?: string;
  phone?: string;
  phone_2?: string;
  instagram?: string;
  website?: string;
  address?: string;
  city?: string | null;
  state?: string | null;
  rubros?: string | null;
  payment_terms: string;
  custom_payment_terms?: string | null;
  credit_days: number;
  status: string;
  user_id: string;
  alert_comment: string | null;
  created_at?: string;
  updated_at?: string;
  materials?: MaterialAssociation[];
}

export interface CatalogMaterialItem {
  id: string;
  name: string;
  code?: string | null;
  category?: string | null;
  unit?: string | null;
}

export interface SuggestedMaterialItem {
  material_id: string | null;
  material_name: string;
  supplier_code: string | null;
  unit: string | null;
  unit_id: string | null;
  is_exempt: boolean;
  unit_price: number;
  count: number;
  dates: Date[];
}

export interface PriceAnalysisItem {
  materialId: string;
  name: string;
  code: string;
  unit: string;
  prices: number[];
  dates: Date[];
  latestPrice: number;
  latestDate: string;
  currency: string;
  min: number;
  max: number;
  avg: number;
  trend: 'up' | 'down' | 'stable';
}

export function useSupplierDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { session } = useSession();
  const isNew = id === 'new';

  // --- Form Local State ---
  const [name, setName] = useState('');
  const [rif, setRif] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phone2, setPhone2] = useState('');
  const [instagram, setInstagram] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [rubros, setRubros] = useState('');
  const [openLocationPopover, setOpenLocationPopover] = useState(false);
  const [paymentTerms, setPaymentTerms] = useState('Contado');
  const [customPaymentTerms, setCustomPaymentTerms] = useState('');
  const [creditDays, setCreditDays] = useState<number>(0);
  const [isActive, setIsActive] = useState(true);
  const [alertComment, setAlertComment] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // --- Search & UI States ---
  const [searchTerm, setSearchTerm] = useState('');
  const [materialPage, setMaterialPage] = useState(1);
  const MATERIAL_PAGE_SIZE = 6;
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [currentFichaUrl, setCurrentFichaUrl] = useState('');
  const [currentFichaTitle, setCurrentFichaTitle] = useState('');
  const [imageZoom, setImageZoom] = useState(100);
  const [imageRotation, setImageRotation] = useState(0);

  // Tab search states
  const [searchPO, setSearchPO] = useState('');
  const [searchSO, setSearchSO] = useState('');
  const [searchPriceHistory, setSearchPriceHistory] = useState('');
  const [searchSuggested, setSearchSuggested] = useState('');

  // Association Dialog States
  const [isAddMaterialOpen, setIsAddMaterialOpen] = useState(false);
  const [materialSearchQuery, setMaterialSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [allCatalogMaterials, setAllCatalogMaterials] = useState<CatalogMaterialItem[]>([]);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);
  const [isAssociating, setIsAssociating] = useState(false);
  const [isMaterialCreationDialogOpen, setIsMaterialCreationDialogOpen] = useState(false);

  // --- Data Fetching ---
  const { data: dbLocations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: getLocations,
    staleTime: 1000 * 60 * 60,
  });

  const municipalitiesFlat = useMemo(() => {
    return dbLocations
      .map((loc) => ({
        city: loc.city,
        state: loc.state,
        label: `${loc.city}, ${loc.state}`,
      }))
      .sort((a, b) => a.city.localeCompare(b.city));
  }, [dbLocations]);

  const { data: supplier, isLoading: isLoadingSupplier } = useQuery<SupplierDetailsData | null>({
    queryKey: ['supplierDetails', id],
    queryFn: async () => {
      if (!id || id === 'new') return null;
      const details = await getSupplierDetails(id);
      if (!details) throw new Error('Proveedor no encontrado.');
      return details as SupplierDetailsData;
    },
    enabled: !!id && id !== 'new',
  });

  const { data: purchaseOrders = [] } = useQuery({
    queryKey: ['supplierPurchaseOrders', id],
    queryFn: () => purchaseOrderService.getBySupplierId(id!),
    enabled: !!id && id !== 'new',
  });

  const { data: serviceOrders = [] } = useQuery({
    queryKey: ['supplierServiceOrders', id],
    queryFn: () => serviceOrderService.getBySupplierId(id!),
    enabled: !!id && id !== 'new',
  });

  const { data: supplierPriceHistory = [] } = useQuery({
    queryKey: ['supplierPriceHistory', id],
    queryFn: () => getPriceHistoryBySupplierId(id!),
    enabled: !!id && id !== 'new',
  });

  const { data: supplierFichas = [], isLoading: isLoadingFichaStatus } = useQuery({
    queryKey: ['supplierFichas', id],
    queryFn: () => getFichaTecnicaBySupplierId(id!),
    enabled: !!id && id !== 'new',
    staleTime: 1000 * 60 * 5,
  });

  const fichasSet = useMemo(() => {
    const set = new Set<string>();
    (supplierFichas || []).forEach((f: FichaTecnica) => {
      if (f.nombre_producto) {
        set.add(f.nombre_producto.trim().toLowerCase());
      }
    });
    return set;
  }, [supplierFichas]);

  const { data: categories = [] } = useQuery({
    queryKey: ['material_categories'],
    queryFn: getAllMaterialCategories,
    staleTime: 1000 * 60 * 10,
  });

  const materialsWithStatus = useMemo(() => {
    if (!supplier?.materials) return [];
    return supplier.materials.map((sm) => {
      const matNameLower = sm.materials?.name ? sm.materials.name.trim().toLowerCase() : '';
      return {
        ...sm,
        hasFichaResult: matNameLower ? fichasSet.has(matNameLower) : false,
        isLoadingFicha: isLoadingFichaStatus,
      };
    });
  }, [supplier?.materials, fichasSet, isLoadingFichaStatus]);

  useEffect(() => {
    if (isNew) {
      setName('');
      setRif('');
      setEmail('');
      setPhone('');
      setPhone2('');
      setInstagram('');
      setWebsite('');
      setAddress('');
      setState('');
      setCity('');
      setRubros('');
      setPaymentTerms('Contado');
      setCustomPaymentTerms('');
      setCreditDays(0);
      setIsActive(true);
      setAlertComment('');
    } else if (supplier) {
      setName(supplier.name || '');
      setRif(isGenericRif(supplier.rif) ? '' : supplier.rif || '');
      setEmail(supplier.email || '');
      setPhone(supplier.phone || '');
      setPhone2(supplier.phone_2 || '');
      setInstagram(supplier.instagram || '');
      setWebsite(supplier.website || '');
      setAddress(supplier.address || '');
      setState(supplier.state || '');
      setCity(supplier.city || '');
      setRubros(supplier.rubros || '');
      setPaymentTerms(supplier.payment_terms || 'Contado');
      setCustomPaymentTerms(supplier.custom_payment_terms || '');
      setCreditDays(supplier.credit_days || 0);
      setIsActive(supplier.status === 'Active' || supplier.status === 'Activo');
      setAlertComment(supplier.alert_comment || '');
    }
  }, [supplier, isNew]);

  const handleAddressChange = useCallback(
    (val: string) => {
      setAddress(val);
      if (val && dbLocations.length > 0) {
        const { state: detectedState, city: detectedCity } = detectLocation(val, dbLocations);
        if (detectedState) setState(detectedState);
        if (detectedCity) setCity(detectedCity);
      }
    },
    [dbLocations]
  );

  const handlePaymentTermsChange = useCallback(
    (val: string) => {
      setPaymentTerms(val);
      if (val === 'Contado') {
        setCreditDays(0);
        setCustomPaymentTerms('');
      } else if (val === 'Crédito') {
        if (!creditDays || creditDays === 0) setCreditDays(15);
        setCustomPaymentTerms('');
      } else if (val === 'Otro') {
        setCreditDays(0);
      }
    },
    [creditDays]
  );

  const handleSaveChanges = useCallback(async () => {
    const trimmedName = name.trim().toUpperCase();
    if (!trimmedName) {
      toast.error('El nombre o razón social del proveedor es obligatorio.');
      return;
    }

    if (isNew && !phone.trim()) {
      toast.error('El teléfono principal es obligatorio al crear un proveedor.');
      return;
    }

    let formattedRif = rif.trim();
    if (formattedRif && formattedRif.toUpperCase() !== 'SR' && !formattedRif.toUpperCase().startsWith('SR')) {
      const validated = validateRif(formattedRif);
      if (!validated) {
        toast.error('Formato de RIF inválido. Ej: J-12345678-9, V-12345678, o SR si no posee.');
        return;
      }
      formattedRif = validated;
    } else {
      if (!isNew && supplier?.rif?.startsWith('SR')) {
        formattedRif = supplier.rif;
      } else {
        const invisibleSuffix = Date.now()
          .toString()
          .split('')
          .map((d) => String.fromCharCode(0x200b + (parseInt(d, 10) % 3)))
          .join('');
        formattedRif = 'SR' + invisibleSuffix;
      }
    }

    try {
      setIsSaving(true);
      const supplierPayload = {
        name: trimmedName,
        rif: formattedRif,
        email: email.trim() || null,
        phone: phone.trim() || null,
        phone_2: phone2.trim() || null,
        instagram: instagram.trim() || null,
        website: website.trim() || null,
        address: address.trim() || null,
        state: state.trim() || null,
        city: city.trim() || null,
        rubros: rubros.trim() || null,
        payment_terms: paymentTerms === 'Otro' ? 'Otro' : paymentTerms === 'Crédito' ? 'Crédito' : 'Contado',
        custom_payment_terms: paymentTerms === 'Otro' ? customPaymentTerms.trim() || null : null,
        credit_days: paymentTerms === 'Crédito' ? Number(creditDays) || 0 : 0,
        status: isActive ? 'Active' : 'Inactive',
        alert_comment: alertComment.trim() || null,
        user_id: session?.user?.id || '',
      };

      if (isNew) {
        const newSupplier = await createSupplier(supplierPayload, []);
        if (newSupplier) {
          toast.success('Proveedor creado exitosamente.');
          queryClient.invalidateQueries({ queryKey: ['suppliers_paginated'] });
          navigate(`/suppliers/${newSupplier.id}`);
        }
      } else {
        if (!supplier) return;
        const currentMaterialsPayload: SupplierMaterialPayload[] = (supplier.materials || []).map((m) => ({
          material_id: m.material_id,
          unit_id: m.unit_id || undefined,
          specification: m.specification || '',
        }));

        await updateSupplier(supplier.id, supplierPayload, currentMaterialsPayload);
        toast.success('Cambios guardados correctamente.');
        queryClient.invalidateQueries({ queryKey: ['supplierDetails', id] });
        queryClient.invalidateQueries({ queryKey: ['suppliers_paginated'] });
      }
    } catch (err: unknown) {
      console.error('Error saving supplier:', err);
      const pgCode = (err as { code?: string })?.code;
      const errMsg = err instanceof Error ? err.message : 'Ocurrió un error al guardar los datos del proveedor.';
      if (pgCode === '23505') {
        toast.error('El RIF ingresado ya pertenece a otro proveedor registrado.');
      } else {
        toast.error(errMsg);
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    name,
    isNew,
    phone,
    rif,
    supplier,
    email,
    phone2,
    instagram,
    website,
    address,
    state,
    city,
    rubros,
    paymentTerms,
    customPaymentTerms,
    creditDays,
    isActive,
    alertComment,
    session?.user?.id,
    queryClient,
    navigate,
    id,
  ]);

  const handleOpenAddMaterial = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('id, name, code, category, unit')
        .eq('status', 'active')
        .order('name', { ascending: true })
        .limit(100);
      if (error) throw error;
      setAllCatalogMaterials((data as CatalogMaterialItem[]) || []);
      setSelectedMaterialIds((supplier?.materials || []).map((m) => m.material_id));
      setMaterialSearchQuery('');
      setIsAddMaterialOpen(true);
    } catch (err) {
      console.error('Error fetching catalog materials:', err);
      toast.error('No se pudieron cargar los materiales del catálogo.');
    }
  }, [supplier?.materials]);

  useEffect(() => {
    if (!isAddMaterialOpen) return;

    const delayDebounceFn = setTimeout(async () => {
      try {
        const cleanedSearch = cleanInvisibleChars(materialSearchQuery).trim();
        let queryBuilder = supabase
          .from('materials')
          .select('id, name, code, category, unit')
          .eq('status', 'active')
          .order('name', { ascending: true })
          .limit(80);

        if (selectedCategoryFilter && selectedCategoryFilter !== 'ALL') {
          queryBuilder = queryBuilder.eq('category', selectedCategoryFilter);
        }

        if (cleanedSearch) {
          queryBuilder = queryBuilder.or(
            `name.ilike.%${cleanedSearch}%,code.ilike.%${cleanedSearch}%,category.ilike.%${cleanedSearch}%`
          );
        }

        const { data, error } = await queryBuilder;
        if (error) throw error;
        setAllCatalogMaterials((data as CatalogMaterialItem[]) || []);
      } catch (err) {
        console.error('Error searching materials:', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [materialSearchQuery, selectedCategoryFilter, isAddMaterialOpen]);

  const handleMaterialCreatedFromDialog = useCallback(
    (newMaterial: CatalogMaterialItem & { material_id?: string }) => {
      if (!newMaterial) return;
      const matId = newMaterial.id || newMaterial.material_id;
      if (matId) {
        setSelectedMaterialIds((prev) => Array.from(new Set([...prev, matId])));
        setAllCatalogMaterials((prev) => [newMaterial, ...prev.filter((m) => m.id !== matId)]);
      }
      queryClient.invalidateQueries({ queryKey: ['supplierDetails', id] });
      queryClient.invalidateQueries({ queryKey: ['material_categories'] });
      setIsMaterialCreationDialogOpen(false);
      showSuccess(`Material "${newMaterial.name || ''}" vinculado exitosamente.`);
    },
    [queryClient, id]
  );

  const handleSaveMaterialAssociations = useCallback(async () => {
    if (!supplier) return;
    try {
      setIsAssociating(true);
      const originalIds = (supplier.materials || []).map((m) => m.material_id);
      const idsToAdd = selectedMaterialIds.filter((matId) => !originalIds.includes(matId));
      const idsToRemove = originalIds.filter((matId) => !selectedMaterialIds.includes(matId));

      if (idsToAdd.length > 0) {
        const insertPayloads = idsToAdd.map((materialId) => {
          const matObj = allCatalogMaterials.find((m) => m.id === materialId);
          return {
            supplier_id: supplier.id,
            material_id: materialId,
            unit_id: null,
            user_id: session?.user?.id || '',
            specification: matObj?.category || '',
          };
        });
        const { error: insertError } = await supabase.from('supplier_materials').insert(insertPayloads);
        if (insertError) throw insertError;
      }

      if (idsToRemove.length > 0) {
        const { error: deleteError } = await supabase
          .from('supplier_materials')
          .delete()
          .eq('supplier_id', supplier.id)
          .in('material_id', idsToRemove);
        if (deleteError) throw deleteError;
      }

      showSuccess('Materiales vinculados actualizados exitosamente.');
      queryClient.invalidateQueries({ queryKey: ['supplierDetails', id] });
      setIsAddMaterialOpen(false);
    } catch (err) {
      console.error('Error saving material associations:', err);
      showError('Ocurrió un error al guardar los materiales asociados.');
    } finally {
      setIsAssociating(false);
    }
  }, [supplier, selectedMaterialIds, allCatalogMaterials, session?.user?.id, queryClient, id]);

  const handleRemoveSingleMaterial = useCallback(
    async (supplierMaterialId: string) => {
      try {
        const { error } = await supabase.from('supplier_materials').delete().eq('id', supplierMaterialId);
        if (error) throw error;
        showSuccess('Material desvinculado del proveedor.');
        queryClient.invalidateQueries({ queryKey: ['supplierDetails', id] });
      } catch {
        showError('No se pudo desvincular el material.');
      }
    },
    [queryClient, id]
  );

  // --- Metrics & Calculations ---
  const stats = useMemo(() => {
    const approvedPOs = purchaseOrders.filter(
      (po) => po.status === 'Approved' || po.status === 'Paid' || po.status === 'Received'
    );
    const approvedSOs = serviceOrders.filter(
      (so) => so.status === 'Approved' || so.status === 'Paid' || so.status === 'Received'
    );

    return {
      totalOrdersCount: purchaseOrders.length + serviceOrders.length,
      approvedOrdersCount: approvedPOs.length + approvedSOs.length,
      materialsCount: supplier?.materials?.length || 0,
      creditDays: creditDays || supplier?.credit_days || 0,
      paymentTerms: paymentTerms || supplier?.payment_terms || 'Contado',
    };
  }, [purchaseOrders, serviceOrders, supplier, creditDays, paymentTerms]);

  const suggestedMaterials = useMemo(() => {
    const allItems: Array<{
      material_id: string | null;
      material_name: string;
      supplier_code: string | null;
      unit: string | null;
      unit_id: string | null;
      is_exempt: boolean;
      unit_price: number;
      issue_date: string;
    }> = [];

    (purchaseOrders || []).forEach((po) => {
      (po.purchase_order_items || []).forEach((item) => {
        allItems.push({
          material_id: item.material_id || null,
          material_name: item.material_name,
          supplier_code: item.supplier_code || null,
          unit: item.unit || null,
          unit_id: item.unit_id || null,
          is_exempt: !!item.is_exempt,
          unit_price: Number(item.unit_price) || 0,
          issue_date: po.issue_date || po.created_at || '',
        });
      });
    });

    if (allItems.length === 0) return [];

    const materialMap: Record<string, SuggestedMaterialItem> = {};

    allItems.forEach((item) => {
      const key = item.material_id || item.material_name;
      if (!key) return;
      const orderDate = item.issue_date ? new Date(item.issue_date) : new Date(0);

      if (!materialMap[key]) {
        materialMap[key] = {
          material_id: item.material_id,
          material_name: item.material_name,
          supplier_code: item.supplier_code,
          unit: item.unit,
          unit_id: item.unit_id,
          is_exempt: item.is_exempt,
          unit_price: item.unit_price,
          count: 0,
          dates: [orderDate],
        };
      } else {
        materialMap[key].dates.push(orderDate);
        const currentDates = materialMap[key].dates;
        const maxTime = Math.max(...currentDates.map((x) => x.getTime()));
        const latestDateIndex = currentDates.findIndex((d) => d.getTime() === maxTime);
        if (latestDateIndex === currentDates.length - 1) {
          materialMap[key].unit_price = item.unit_price;
        }
      }
      materialMap[key].count += 1;
    });

    return Object.values(materialMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
  }, [purchaseOrders]);

  const [selectedSuggestIds, setSelectedSuggestIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (suggestedMaterials.length > 0) {
      const initialIds = new Set<string>();
      suggestedMaterials.forEach((m) => {
        const key = m.material_id || m.material_name;
        if (key) initialIds.add(key);
      });
      setSelectedSuggestIds(initialIds);
    }
  }, [suggestedMaterials]);

  const toggleSuggestSelection = useCallback((key: string) => {
    setSelectedSuggestIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const handleGenerateOCFromSuggestions = useCallback(() => {
    if (!supplier) return;
    const selectedItems = suggestedMaterials
      .filter((m) => {
        const key = m.material_id || m.material_name;
        return key && selectedSuggestIds.has(key);
      })
      .map((m) => ({
        material_id: m.material_id,
        material_name: m.material_name,
        supplier_code: m.supplier_code,
        unit_price: m.unit_price,
        is_exempt: m.is_exempt,
        unit: m.unit,
        unit_id: m.unit_id,
      }));

    if (selectedItems.length === 0) {
      toast.error('Por favor selecciona al menos un material sugerido.');
      return;
    }

    navigate('/generate-po', {
      state: {
        supplier,
        suggestedItems: selectedItems,
      },
    });
  }, [supplier, suggestedMaterials, selectedSuggestIds, navigate]);

  const priceAnalysisByMaterial: PriceAnalysisItem[] = useMemo(() => {
    const rawEntries: Array<{
      materialId: string;
      name: string;
      code: string;
      unit: string;
      price: number;
      date: Date;
      recorded_at: string;
      currency: string;
    }> = [];

    (supplierPriceHistory || []).forEach((entry) => {
      const matId = entry.material_id;
      if (!matId) return;
      const matRecord = entry.materials as { name?: string; code?: string; unit?: string } | undefined;
      rawEntries.push({
        materialId: matId,
        name: matRecord?.name || 'Desconocido',
        code: matRecord?.code || 'S/C',
        unit: entry.units_of_measure?.name || matRecord?.unit || 'UND',
        price: Number(entry.unit_price) || 0,
        date: new Date(entry.recorded_at),
        recorded_at: entry.recorded_at,
        currency: entry.currency || 'USD',
      });
    });

    (purchaseOrders || []).forEach((po) => {
      (po.purchase_order_items || []).forEach((item) => {
        const matId = item.material_id || item.material_name;
        if (!matId) return;
        const recorded = po.issue_date || po.created_at || new Date().toISOString();
        rawEntries.push({
          materialId: matId,
          name: item.material_name || 'Material',
          code: item.supplier_code || 'S/C',
          unit: item.unit || 'UND',
          price: Number(item.unit_price) || 0,
          date: new Date(recorded),
          recorded_at: recorded,
          currency: po.currency || 'USD',
        });
      });
    });

    if (rawEntries.length === 0) return [];

    const groups: Record<
      string,
      {
        materialId: string;
        name: string;
        code: string;
        unit: string;
        prices: number[];
        dates: Date[];
        latestPrice: number;
        latestDate: string;
        currency: string;
      }
    > = {};

    rawEntries.forEach((entry) => {
      const key = entry.materialId;
      if (!groups[key]) {
        groups[key] = {
          materialId: entry.materialId,
          name: entry.name,
          code: entry.code,
          unit: entry.unit,
          prices: [entry.price],
          dates: [entry.date],
          latestPrice: entry.price,
          latestDate: entry.recorded_at,
          currency: entry.currency,
        };
      } else {
        groups[key].prices.push(entry.price);
        groups[key].dates.push(entry.date);
        if (entry.date > new Date(groups[key].latestDate)) {
          groups[key].latestPrice = entry.price;
          groups[key].latestDate = entry.recorded_at;
          groups[key].currency = entry.currency;
        }
      }
    });

    return Object.values(groups).map((g) => {
      const validPrices = g.prices.filter((p) => p > 0);
      const min = validPrices.length > 0 ? Math.min(...validPrices) : 0;
      const max = validPrices.length > 0 ? Math.max(...validPrices) : 0;
      const avg = validPrices.length > 0 ? validPrices.reduce((sum, p) => sum + p, 0) / validPrices.length : 0;

      let trend: 'up' | 'down' | 'stable' = 'stable';
      if (g.latestPrice > avg * 1.02) trend = 'up';
      else if (g.latestPrice < avg * 0.98) trend = 'down';

      return { ...g, min, max, avg, trend };
    });
  }, [supplierPriceHistory, purchaseOrders]);

  const filteredPurchaseOrders = useMemo(() => {
    if (!purchaseOrders) return [];
    if (!searchPO.trim()) return purchaseOrders;
    const q = searchPO.toLowerCase().trim();
    return purchaseOrders.filter((po) => {
      const seq = po.sequence_number ? `oc-${po.sequence_number}` : '';
      const poId = String(po.id || '');
      const date = po.issue_date ? new Date(po.issue_date).toLocaleDateString() : '';
      const itemsMatch = (po.purchase_order_items || []).some((it) =>
        (it.material_name || '').toLowerCase().includes(q)
      );
      return seq.includes(q) || poId.toLowerCase().includes(q) || date.includes(q) || matchesStatusSearch(po.status, q) || itemsMatch;
    });
  }, [purchaseOrders, searchPO]);

  const filteredServiceOrders = useMemo(() => {
    if (!serviceOrders) return [];
    if (!searchSO.trim()) return serviceOrders;
    const q = searchSO.toLowerCase().trim();
    return serviceOrders.filter((so) => {
      const seq = so.sequence_number ? `os-${so.sequence_number}` : '';
      const soId = String(so.id || '');
      const date = so.issue_date ? new Date(so.issue_date).toLocaleDateString() : '';
      const equipment = (so.equipment_name || '').toLowerCase();
      const serviceType = (so.service_type || '').toLowerCase();
      const desc = (so.detailed_service_description || '').toLowerCase();
      const itemsMatch = [...(so.service_order_items || []), ...(so.service_order_materials || [])].some((it) =>
        ((it as { description?: string; material_name?: string }).description || (it as { material_name?: string }).material_name || '')
          .toLowerCase()
          .includes(q)
      );
      return (
        seq.includes(q) ||
        soId.toLowerCase().includes(q) ||
        date.includes(q) ||
        matchesStatusSearch(so.status, q) ||
        equipment.includes(q) ||
        serviceType.includes(q) ||
        desc.includes(q) ||
        itemsMatch
      );
    });
  }, [serviceOrders, searchSO]);

  const filteredPriceAnalysis = useMemo(() => {
    if (!priceAnalysisByMaterial) return [];
    if (!searchPriceHistory.trim()) return priceAnalysisByMaterial;
    const q = searchPriceHistory.toLowerCase().trim();
    return priceAnalysisByMaterial.filter(
      (m) =>
        (m.name || '').toLowerCase().includes(q) ||
        (m.code || '').toLowerCase().includes(q) ||
        (m.unit || '').toLowerCase().includes(q)
    );
  }, [priceAnalysisByMaterial, searchPriceHistory]);

  const filteredSuggestedMaterials = useMemo(() => {
    if (!suggestedMaterials) return [];
    if (!searchSuggested.trim()) return suggestedMaterials;
    const q = searchSuggested.toLowerCase().trim();
    return suggestedMaterials.filter(
      (m) =>
        (m.material_name || '').toLowerCase().includes(q) ||
        (m.supplier_code || '').toLowerCase().includes(q) ||
        (m.unit || '').toLowerCase().includes(q)
    );
  }, [suggestedMaterials, searchSuggested]);

  const filteredMaterials = useMemo(() => {
    if (!materialsWithStatus) return [];
    if (!searchTerm.trim()) return materialsWithStatus;

    const lowerSearch = searchTerm.toLowerCase();
    return materialsWithStatus.filter(
      (sm) =>
        sm.materials.name.toLowerCase().includes(lowerSearch) ||
        sm.materials.code?.toLowerCase().includes(lowerSearch) ||
        sm.materials.category?.toLowerCase().includes(lowerSearch) ||
        sm.units_of_measure?.name.toLowerCase().includes(lowerSearch)
    );
  }, [materialsWithStatus, searchTerm]);

  const totalMaterialPages = Math.ceil(filteredMaterials.length / MATERIAL_PAGE_SIZE) || 1;

  const paginatedMaterials = useMemo(() => {
    const start = (materialPage - 1) * MATERIAL_PAGE_SIZE;
    return filteredMaterials.slice(start, start + MATERIAL_PAGE_SIZE);
  }, [filteredMaterials, materialPage]);

  useEffect(() => {
    setMaterialPage(1);
  }, [searchTerm]);

  useEffect(() => {
    if (materialPage > totalMaterialPages) {
      setMaterialPage(totalMaterialPages);
    }
  }, [totalMaterialPages, materialPage]);

  const handleViewFicha = useCallback(
    async (materialName: string) => {
      if (!supplier?.id) return;
      const ficha: FichaTecnica | null = await getFichaTecnicaBySupplierAndProduct(supplier.id, materialName);
      if (ficha && ficha.storage_url) {
        setCurrentFichaUrl(ficha.storage_url);
        setCurrentFichaTitle(`Ficha Técnica: ${materialName}`);
        setImageZoom(100);
        setImageRotation(0);
        setIsViewerOpen(true);
      } else {
        toast.error(`No se encontró una ficha técnica para el material "${materialName}".`);
      }
    },
    [supplier?.id]
  );

  return {
    id,
    isNew,
    isMobile,
    navigate,
    supplier,
    isLoadingSupplier,
    purchaseOrders,
    serviceOrders,
    categories,
    municipalitiesFlat,
    stats,
    // form
    name,
    setName,
    rif,
    setRif,
    email,
    setEmail,
    phone,
    setPhone,
    phone2,
    setPhone2,
    instagram,
    setInstagram,
    website,
    setWebsite,
    address,
    handleAddressChange,
    state,
    setState,
    city,
    setCity,
    rubros,
    setRubros,
    openLocationPopover,
    setOpenLocationPopover,
    paymentTerms,
    handlePaymentTermsChange,
    customPaymentTerms,
    setCustomPaymentTerms,
    creditDays,
    setCreditDays,
    isActive,
    setIsActive,
    alertComment,
    setAlertComment,
    isSaving,
    handleSaveChanges,
    // materials
    searchTerm,
    setSearchTerm,
    materialPage,
    setMaterialPage,
    totalMaterialPages,
    filteredMaterials,
    paginatedMaterials,
    handleRemoveSingleMaterial,
    // viewer
    isViewerOpen,
    setIsViewerOpen,
    currentFichaUrl,
    currentFichaTitle,
    imageZoom,
    setImageZoom,
    imageRotation,
    setImageRotation,
    handleViewFicha,
    // tabs
    searchPO,
    setSearchPO,
    searchSO,
    setSearchSO,
    searchPriceHistory,
    setSearchPriceHistory,
    searchSuggested,
    setSearchSuggested,
    filteredPurchaseOrders,
    filteredServiceOrders,
    priceAnalysisByMaterial,
    filteredPriceAnalysis,
    suggestedMaterials,
    filteredSuggestedMaterials,
    selectedSuggestIds,
    setSelectedSuggestIds,
    toggleSuggestSelection,
    handleGenerateOCFromSuggestions,
    // association dialog
    isAddMaterialOpen,
    setIsAddMaterialOpen,
    materialSearchQuery,
    setMaterialSearchQuery,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    allCatalogMaterials,
    selectedMaterialIds,
    setSelectedMaterialIds,
    isAssociating,
    isMaterialCreationDialogOpen,
    setIsMaterialCreationDialogOpen,
    handleOpenAddMaterial,
    handleMaterialCreatedFromDialog,
    handleSaveMaterialAssociations,
  };
}
