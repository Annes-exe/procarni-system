import { useMemo, useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { updateMaterial, createMaterial } from '@/integrations/supabase/services/materialService';
import { getSuppliersByMaterial, getAllUnits } from '@/integrations/supabase/data';
import { filterUnitsForMaterialCategory, findUnitByCanonicalName, isUnitAllowedForMaterialCategory } from '@/integrations/supabase/services/unitService';
import { getPriceHistoryByMaterialId } from '@/integrations/supabase/services/priceHistoryService';
import { getAllMaterialCategories } from '@/integrations/supabase/services/materialCategoryService';
import { useSession } from '@/components/SessionContextProvider';
import { useShoppingCart } from '@/context/ShoppingCartContext';

export type SpecialStructureType = 'NONE' | 'TRIPAS' | 'BOLSAS_TERMO';

export interface MaterialRecord {
  id: string;
  code: string | null;
  name: string;
  category: string | null;
  unit: string | null;
  unit_id: string | null;
  is_exempt: boolean | null;
  status: string | null;
  is_master: boolean | null;
  base_material_id: string | null;
  color: string | null;
  brand: string | null;
  search_aliases: string[] | null;
  created_at: string;
  updated_at: string | null;
}

export interface MaterialSupplierItem {
  id: string;
  name: string;
  city?: string | null;
}

export interface PriceHistoryItem {
  id?: string;
  recorded_at: string;
  unit_price: number;
  currency?: string | null;
  unit?: string | null;
  exchange_rate?: number | null;
  reference_doc?: string | null;
  purchase_order_id?: string | null;
  suppliers?: { name?: string | null } | null;
  purchase_orders?: {
    id: string;
    issue_date?: string | null;
    sequence_number?: number | null;
  } | null;
}

export interface MaterialPOItem {
  id: string;
  quantity: number;
  unit_price: number;
  purchase_orders: {
    id: string;
    sequence_number: number | null;
    status: string;
    issue_date: string | null;
    suppliers: {
      name: string;
    } | null;
  } | null;
}

export interface BasicSupplierOption {
  id: string;
  name: string;
  city?: string | null;
}

export interface PurchaseStats {
  timesPurchasedThisMonth: number;
  lastCost: number;
  lastCurrency: string;
  trend: 'up' | 'down' | 'stable';
  lastPurchaseDate: string | null;
  lastSupplier: string;
  demand: string;
  purchase_order_id: string | null;
}

interface JsPDFWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY?: number;
  };
}

export const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  FRESCA: { bg: 'bg-red-50', text: 'text-procarni-primary', border: 'border-procarni-primary/20' },
  SECA: { bg: 'bg-amber-50', text: 'text-procarni-alert', border: 'border-procarni-alert/20' },
  EMPAQUE: { bg: 'bg-blue-50', text: 'text-procarni-blue', border: 'border-procarni-blue/20' },
  ETIQUETA: { bg: 'bg-slate-100', text: 'text-procarni-dark', border: 'border-procarni-dark/20' },
};

export const fmt = (n: unknown, dec = 2): string => {
  const num = Number(n);
  if (isNaN(num)) return '0';
  return num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: dec });
};

export const translateStatus = (status: string): string => {
  const map: Record<string, string> = {
    Draft: 'Borrador',
    Pending: 'Pendiente',
    Approved: 'Aprobada',
    Received: 'Recibido',
    Cancelled: 'Cancelada',
  };
  return map[status] || status;
};

export function useMaterialGeneralProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addItem, clearCart } = useShoppingCart();
  const { session } = useSession();
  const isNew = id === 'new';

  const { data: material, isLoading: isLoadingMaterial } = useQuery<MaterialRecord | null>({
    queryKey: ['materialDetail', id],
    queryFn: async () => {
      if (!id || id === 'new') return null;
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as MaterialRecord;
    },
    enabled: !!id && id !== 'new',
  });

  const { data: categories = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ['material_categories'],
    queryFn: getAllMaterialCategories,
  });

  const { data: units = [] } = useQuery({
    queryKey: ['units_of_measure'],
    queryFn: getAllUnits,
  });

  const { data: suppliers = [], isLoading: isLoadingSuppliers } = useQuery<MaterialSupplierItem[]>({
    queryKey: ['materialSuppliers', id],
    queryFn: () => (id && id !== 'new' ? getSuppliersByMaterial(id) : Promise.resolve([])),
    enabled: !!id && id !== 'new',
  });

  const {
    data: priceHistory = [],
    refetch: refetchPriceHistory,
    isFetching: isFetchingPriceHistory,
  } = useQuery<PriceHistoryItem[]>({
    queryKey: ['priceHistory', id],
    queryFn: () => (id && id !== 'new' ? getPriceHistoryByMaterialId(id) : Promise.resolve([])),
    enabled: !!id && id !== 'new',
  });

  const { data: materialPOs = [], isLoading: isLoadingPOs } = useQuery<MaterialPOItem[]>({
    queryKey: ['materialPOs', id],
    queryFn: async () => {
      if (!id || id === 'new') return [];
      const { data, error } = await supabase
        .from('purchase_order_items')
        .select(`
          id,
          quantity,
          unit_price,
          purchase_orders (
            id,
            sequence_number,
            status,
            issue_date,
            suppliers (
              name
            )
          )
        `)
        .eq('material_id', id);
      if (error) throw error;
      return (data || []) as unknown as MaterialPOItem[];
    },
    enabled: !!id && id !== 'new',
  });

  // Price History Report Filters
  const [filterPeriod, setFilterPeriod] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Form states
  const [materialName, setMaterialName] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isExempt, setIsExempt] = useState<boolean>(false);
  const [selectedParentId, setSelectedParentId] = useState<string>('');
  const [selectedParentName, setSelectedParentName] = useState<string>('');
  const [isMasterLocal, setIsMasterLocal] = useState<boolean>(false);
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [nameProvided, setNameProvided] = useState<string>('');
  const [color, setColor] = useState<string>('');
  const [brand, setBrand] = useState<string>('');

  // Special structured name states (TRIPAS, BOLSAS, TERMOFORMADO)
  const [specialStructure, setSpecialStructure] = useState<SpecialStructureType>('NONE');

  // TRIPAS states
  const [tripaTipo, setTripaTipo] = useState<string>('PLASTICA');
  const [tripaMedida, setTripaMedida] = useState<string>('');
  const [tripaColor, setTripaColor] = useState<string>('');
  const [tripaMetros, setTripaMetros] = useState<string>('');
  const [tripaVariaciones, setTripaVariaciones] = useState<string[]>([]);

  // BOLSAS & TERMOFORMADO states
  const [btPrefix, setBtPrefix] = useState<string>('BOLSAS');
  const [btTipo, setBtTipo] = useState<string>('AL VACIO');
  const [btVariaciones, setBtVariaciones] = useState<string[]>([]);
  const [btMedidaValor, setBtMedidaValor] = useState<string>('');
  const [btMedidaUnidad, setBtMedidaUnidad] = useState<string>('CM');
  const [btColor, setBtColor] = useState<string>('');
  const [btMicra, setBtMicra] = useState<string>('');
  const [btUso, setBtUso] = useState<string>('');

  const [isSaving, setIsSaving] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [activeHistoryTab, setActiveHistoryTab] = useState('precios');

  // Supplier Association Dialog state
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');
  const [allSuppliers, setAllSuppliers] = useState<BasicSupplierOption[]>([]);
  const [selectedSupplierIds, setSelectedSupplierIds] = useState<string[]>([]);
  const [isAssociating, setIsAssociating] = useState(false);

  const filteredPriceHistory = useMemo(() => {
    if (!priceHistory || priceHistory.length === 0) return [];

    return priceHistory.filter((item) => {
      const recDate = new Date(item.recorded_at);

      if (filterPeriod === 'week') {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        return recDate >= oneWeekAgo;
      }
      if (filterPeriod === 'month') {
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
        return recDate >= oneMonthAgo;
      }
      if (filterPeriod === 'day') {
        if (!startDate) return true;
        const targetDate = new Date(startDate + 'T00:00:00');
        return recDate.toDateString() === targetDate.toDateString();
      }
      if (filterPeriod === 'custom') {
        let matchStart = true;
        let matchEnd = true;
        if (startDate) {
          const start = new Date(startDate + 'T00:00:00');
          matchStart = recDate >= start;
        }
        if (endDate) {
          const end = new Date(endDate + 'T23:59:59');
          matchEnd = recDate <= end;
        }
        return matchStart && matchEnd;
      }
      return true;
    });
  }, [priceHistory, filterPeriod, startDate, endDate]);

  const handleDownloadPriceHistoryPDF = useCallback(() => {
    try {
      const doc = new jsPDF() as JsPDFWithAutoTable;
      const dateStr = new Date().toLocaleDateString('es-VE');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(27, 41, 74);
      doc.text('PROCARNI', 14, 20);

      doc.setFontSize(8);
      doc.setTextColor(136, 10, 10);
      doc.text('SYSTEM', 14, 24);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text('Reporte de Historial de Precios', 200, 18, { align: 'right' });

      let periodLabel = 'Todos los registros';
      if (filterPeriod === 'week') periodLabel = 'Última Semana';
      else if (filterPeriod === 'month') periodLabel = 'Último Mes';
      else if (filterPeriod === 'day') {
        periodLabel = startDate ? `Día: ${format(new Date(startDate + 'T00:00:00'), 'dd/MM/yyyy')}` : 'Todos los registros';
      } else if (filterPeriod === 'custom') {
        if (!startDate && !endDate) {
          periodLabel = 'Todos los registros';
        } else {
          const from = startDate ? format(new Date(startDate), 'dd/MM/yyyy') : 'Inicio';
          const to = endDate ? format(new Date(endDate), 'dd/MM/yyyy') : 'Fin';
          periodLabel = `Periodo: ${from} - ${to}`;
        }
      }

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(`Ítem: ${materialName || 'Material'} (${material?.code || 'S/C'})`, 14, 32);
      doc.text(`Periodo: ${periodLabel}`, 200, 23, { align: 'right' });
      doc.text(`Fecha Emisión: ${dateStr}`, 200, 28, { align: 'right' });

      const tableData = filteredPriceHistory.map((ph) => {
        const po = ph.purchase_orders;
        const year = po?.issue_date ? new Date(po.issue_date).getFullYear() : new Date(ph.recorded_at).getFullYear();
        const month = po?.issue_date
          ? String(new Date(po.issue_date).getMonth() + 1).padStart(2, '0')
          : String(new Date(ph.recorded_at).getMonth() + 1).padStart(2, '0');
        const displayId = po
          ? `OC-${year}-${month}-${String(po.sequence_number || 0).padStart(3, '0')}`
          : ph.reference_doc || 'Manual';
        const cur = ph.currency || 'USD';
        const sym = cur === 'VES' ? 'Bs. ' : cur === 'EUR' ? '€' : '$';

        return [
          new Date(ph.recorded_at).toLocaleDateString('es-VE'),
          ph.suppliers?.name || 'Desconocido',
          displayId,
          ph.unit || material?.unit || 'KG',
          `${sym}${ph.unit_price.toFixed(4)}`,
          cur,
          ph.exchange_rate ? ph.exchange_rate.toFixed(2) : '-',
        ];
      });

      autoTable(doc, {
        startY: 38,
        head: [['Fecha', 'Proveedor', 'Referencia', 'Unidad', 'Precio Unitario', 'Moneda', 'Tasa']],
        body: tableData,
        theme: 'plain',
        headStyles: {
          fillColor: [248, 250, 252],
          textColor: [71, 85, 105],
          fontStyle: 'bold',
          fontSize: 8.5,
          lineWidth: { bottom: 1 },
          lineColor: [226, 232, 240],
        },
        bodyStyles: {
          textColor: [15, 23, 42],
          fontSize: 8,
          lineWidth: { bottom: 0.5 },
          lineColor: [241, 245, 249],
        },
        alternateRowStyles: {
          fillColor: [250, 250, 250],
        },
        margin: { top: 38 },
      });

      const finalY = doc.lastAutoTable?.finalY || 40;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('Reporte generado automáticamente desde el Perfil de Materiales - Procarni.', 14, finalY + 15);

      const fileDate = new Date().toISOString().split('T')[0];
      doc.save(`Reporte_Historial_Precios_${(materialName || 'Material').replace(/\s+/g, '_')}_${fileDate}.pdf`);
      toast.success('Reporte PDF del Historial de Precios descargado exitosamente.');
    } catch (error) {
      console.error('PDF Export Error:', error);
      toast.error('Ocurrió un error al generar el PDF del historial de precios.');
    }
  }, [filteredPriceHistory, filterPeriod, startDate, endDate, materialName, material]);

  const handleOpenAddSupplier = async () => {
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .select('id, name, city')
        .eq('status', 'Active')
        .order('name', { ascending: true })
        .limit(50);
      if (error) throw error;
      setAllSuppliers((data || []) as BasicSupplierOption[]);
      setSelectedSupplierIds(suppliers.map((s) => s.id));
      setSupplierSearchQuery('');
      setIsAddSupplierOpen(true);
    } catch (err) {
      console.error('Error fetching suppliers:', err);
      toast.error('No se pudieron cargar los proveedores.');
    }
  };

  const handleSaveSupplierAssociations = async () => {
    if (!material) return;
    try {
      setIsAssociating(true);
      const originalIds = suppliers.map((s) => s.id);

      const idsToAdd = selectedSupplierIds.filter((sid) => !originalIds.includes(sid));
      const idsToRemove = originalIds.filter((sid) => !selectedSupplierIds.includes(sid));

      if (idsToAdd.length > 0) {
        const insertPayloads = idsToAdd.map((supplierId) => ({
          supplier_id: supplierId,
          material_id: material.id,
          unit_id: selectedUnitId || material.unit_id || '',
          user_id: session?.user?.id || '',
        }));
        const { error: insertError } = await supabase.from('supplier_materials').insert(insertPayloads);
        if (insertError) throw insertError;
      }

      if (idsToRemove.length > 0) {
        const { error: deleteError } = await supabase
          .from('supplier_materials')
          .delete()
          .eq('material_id', material.id)
          .in('supplier_id', idsToRemove);
        if (deleteError) throw deleteError;
      }

      toast.success('Relaciones de proveedores actualizadas.');
      queryClient.invalidateQueries({ queryKey: ['materialSuppliers', id] });
      setIsAddSupplierOpen(false);
    } catch (err) {
      console.error('Error saving supplier associations:', err);
      toast.error('Ocurrió un error al guardar las asociaciones.');
    } finally {
      setIsAssociating(false);
    }
  };

  const fetchMasterMaterials = useCallback(
    async (query: string) => {
      const searchTargetName = materialName.trim() || query.trim();

      const { data, error } = await supabase.rpc('search_master_materials_suggested', {
        p_target_name: searchTargetName,
        p_search_query: query.trim(),
        p_exclude_id: material?.id || null,
      });

      if (error) {
        console.error('[search_master_materials_suggested Error]:', error);
        return [];
      }

      return (
        (data as Array<{
          id: string;
          name: string;
          category?: string | null;
          code?: string | null;
          is_suggested?: boolean;
        }>) || []
      ).map((item) => ({
        id: item.id,
        name: `${item.name}${item.category ? ` - ${item.category}` : ''}${item.code ? ` (${item.code})` : ''}`,
        group: item.is_suggested ? '⭐ Grupos Sugeridos (Similitud)' : 'Todos los Ítems Oro / Grupos',
      }));
    },
    [materialName, material?.id]
  );

  // Search effect on suppliers with 300ms debounce
  useEffect(() => {
    if (!isAddSupplierOpen) return;

    const delayDebounceFn = setTimeout(async () => {
      try {
        let queryBuilder = supabase
          .from('suppliers')
          .select('id, name, city')
          .eq('status', 'Active')
          .order('name', { ascending: true })
          .limit(50);

        if (supplierSearchQuery.trim()) {
          queryBuilder = queryBuilder.ilike('name', `%${supplierSearchQuery.trim()}%`);
        }

        const { data, error } = await queryBuilder;
        if (error) throw error;
        setAllSuppliers((data || []) as BasicSupplierOption[]);
      } catch (err) {
        console.error('Error searching suppliers:', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [supplierSearchQuery, isAddSupplierOpen]);

  // Initialize defaults for new material
  useEffect(() => {
    if (!isNew) return;
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0].name);
    }
    if (units.length > 0 && !selectedUnitId) {
      setSelectedUnitId(units[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, categories, units]);

  // Sync state with loaded material data
  useEffect(() => {
    if (isNew || !material) return;

    setMaterialName(material.name || '');
    setSelectedCategory(material.category || '');
    setIsActive(material.status !== 'archived');
    setIsExempt(material.is_exempt || false);
    setIsMasterLocal(material.is_master || false);
    setSelectedParentId(material.base_material_id || '');
    setShowSearch(!!material.base_material_id);
    setColor(material.color || '');
    setBrand(material.brand || '');
    setNameProvided(material.search_aliases ? material.search_aliases.join(', ') : '');

    if (material.name && material.name.toUpperCase().startsWith('TRIPAS')) {
      setSpecialStructure('TRIPAS');
      const nameUpper = material.name.toUpperCase();

      const tipos = ['PLASTICA', 'CELULOSA', 'FIBROSA', 'COLAGENO', 'CERO MERMA'];
      const foundTipo = tipos.find((t) => nameUpper.includes(t));
      if (foundTipo) setTripaTipo(foundTipo);

      const medidaMatch = nameUpper.match(/(\S+)\s+CM/);
      if (medidaMatch) setTripaMedida(medidaMatch[1]);

      const metrosMatch = nameUpper.match(/\(METROS\s+X\s+CAJA:\s*([^\s)]+)\s*MT\)/);
      if (metrosMatch) setTripaMetros(metrosMatch[1]);

      const tripaVars = ['CORRUGADA', 'LISA', 'TIMBRADA'];
      const foundTripaVars = tripaVars.filter((v) => nameUpper.includes(v));
      setTripaVariaciones(foundTripaVars);

      let remaining = nameUpper.replace('TRIPAS', '');
      if (foundTipo) remaining = remaining.replace(foundTipo, '');
      if (medidaMatch) remaining = remaining.replace(medidaMatch[0], '');
      if (metrosMatch) remaining = remaining.replace(metrosMatch[0], '');
      foundTripaVars.forEach((v) => {
        remaining = remaining.replace(v, '');
      });

      const cleanRemaining = remaining.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
      setTripaColor(cleanRemaining);
    } else if (
      material.name &&
      (material.name.toUpperCase().startsWith('BOLSAS') ||
        material.name.toUpperCase().startsWith('TERMOFORMADO'))
    ) {
      setSpecialStructure('BOLSAS_TERMO');
      const nameUpper = material.name.toUpperCase();

      const isTermo = nameUpper.startsWith('TERMOFORMADO');
      setBtPrefix(isTermo ? 'TERMOFORMADO' : 'BOLSAS');

      const btTipos = ['AL VACIO', 'TERMOENCOGIBLES', 'PARA BULTOS', 'CON ASAS', 'PARA CESTAS'];
      const foundBtTipo = btTipos.find((t) => nameUpper.includes(t));
      if (foundBtTipo) setBtTipo(foundBtTipo);

      const btVars = ['ALTA BARRERA', 'GRIP AND TEAR', 'RESPIRABLE S/BARRERA', 'TIMBRADA'];
      const foundBtVars = btVars.filter((v) => nameUpper.includes(v));
      setBtVariaciones(foundBtVars);

      const btMedidaMatch = nameUpper.match(/(\S+)\s+(CM|IN|KG)/);
      if (btMedidaMatch) {
        setBtMedidaValor(btMedidaMatch[1]);
        setBtMedidaUnidad(btMedidaMatch[2]);
      }

      const micraMatch = nameUpper.match(/\(MICRA:\s*([^\s)]+)\s*UM\)/);
      if (micraMatch) setBtMicra(micraMatch[1]);

      const usoMatch = nameUpper.match(/\(USO:\s*([^)]+)\)/);
      if (usoMatch) setBtUso(usoMatch[1]);

      let remaining = nameUpper.replace('BOLSAS', '').replace('TERMOFORMADO', '');
      if (foundBtTipo) remaining = remaining.replace(foundBtTipo, '');
      foundBtVars.forEach((v) => {
        remaining = remaining.replace(v, '');
      });
      if (btMedidaMatch) remaining = remaining.replace(btMedidaMatch[0], '');
      if (micraMatch) remaining = remaining.replace(micraMatch[0], '');
      if (usoMatch) remaining = remaining.replace(usoMatch[0], '');

      const cleanRemaining = remaining.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
      setBtColor(cleanRemaining);
    } else {
      setSpecialStructure('NONE');
    }

    if (material.base_material_id) {
      supabase
        .from('materials')
        .select('name')
        .eq('id', material.base_material_id)
        .single()
        .then(({ data }) => {
          if (data) setSelectedParentName(data.name);
        });
    } else {
      setSelectedParentName('');
    }

    const unitByFk = material.unit_id ? units.find((u) => u.id === material.unit_id) : undefined;
    if (unitByFk) {
      setSelectedUnitId(unitByFk.id);
    } else if (units.length > 0 && material.unit) {
      const matchingUnit = findUnitByCanonicalName(units, material.unit);
      if (matchingUnit) {
        setSelectedUnitId(matchingUnit.id);
      } else if (material.unit_id) {
        setSelectedUnitId(material.unit_id);
      }
    } else if (material.unit_id) {
      setSelectedUnitId(material.unit_id);
    }
  }, [material, units, isNew]);

  // Auto-compile TRIPAS name
  useEffect(() => {
    if (specialStructure === 'TRIPAS' && selectedCategory === 'EMPAQUE') {
      const parts: string[] = ['TRIPAS'];

      if (tripaTipo) parts.push(tripaTipo.toUpperCase().trim());

      const cleanMedida = tripaMedida.toUpperCase().replace(/\s/g, '').trim();
      if (cleanMedida) parts.push(`${cleanMedida} CM`);

      const cleanColor = tripaColor.toUpperCase().trim();
      if (cleanColor) parts.push(cleanColor);

      const cleanMetros = tripaMetros.toUpperCase().replace(/\s/g, '').trim();
      if (cleanMetros) parts.push(`(METROS X CAJA: ${cleanMetros} MT)`);

      if (tripaVariaciones.length > 0) {
        parts.push(tripaVariaciones.map((v) => v.toUpperCase().trim()).join(' '));
      }

      setMaterialName(parts.join(' '));
    }
  }, [specialStructure, tripaTipo, tripaMedida, tripaColor, tripaMetros, tripaVariaciones, selectedCategory]);

  // Auto-compile BOLSAS & TERMOFORMADO name
  useEffect(() => {
    if (specialStructure === 'BOLSAS_TERMO' && selectedCategory === 'EMPAQUE') {
      const parts: string[] = [btPrefix];

      if (btTipo) parts.push(btTipo.toUpperCase().trim());

      const cleanMedida = btMedidaValor.toUpperCase().replace(/\s/g, '').trim();
      if (cleanMedida) parts.push(`${cleanMedida} ${btMedidaUnidad}`);

      const cleanColor = btColor.toUpperCase().trim();
      if (cleanColor) parts.push(cleanColor);

      const cleanMicra = btMicra.toUpperCase().replace(/\s/g, '').trim();
      if (cleanMicra) parts.push(`(MICRA: ${cleanMicra} UM)`);

      const cleanUso = btUso.toUpperCase().trim();
      if (cleanUso) parts.push(`(USO: ${cleanUso})`);

      if (btVariaciones.length > 0) {
        parts.push(btVariaciones.map((v) => v.toUpperCase().trim()).join(' '));
      }

      setMaterialName(parts.join(' '));
    }
  }, [specialStructure, btPrefix, btTipo, btVariaciones, btMedidaValor, btMedidaUnidad, btColor, btMicra, btUso, selectedCategory]);

  // Automatically enable TRIPAS or BOLSAS/TERMO UI when category is EMPAQUE
  useEffect(() => {
    if (selectedCategory === 'EMPAQUE') {
      if (isNew || !materialName) {
        setSpecialStructure('TRIPAS');
      } else if (materialName.toUpperCase().startsWith('TRIPAS')) {
        setSpecialStructure('TRIPAS');
      } else if (
        materialName.toUpperCase().startsWith('BOLSAS') ||
        materialName.toUpperCase().startsWith('TERMOFORMADO')
      ) {
        setSpecialStructure('BOLSAS_TERMO');
      } else {
        setSpecialStructure('NONE');
      }
    } else {
      setSpecialStructure('NONE');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, isNew]);

  const effectiveMaterialNameForUnits =
    specialStructure === 'TRIPAS'
      ? 'TRIPAS'
      : specialStructure === 'BOLSAS_TERMO'
        ? btPrefix
        : materialName;

  const filteredUnits = useMemo(() => {
    return filterUnitsForMaterialCategory(selectedCategory, units, effectiveMaterialNameForUnits);
  }, [selectedCategory, units, effectiveMaterialNameForUnits]);

  // Adjust unit if category or EMPAQUE subtype changes and the current unit is not allowed
  useEffect(() => {
    if (!selectedCategory || units.length === 0 || !selectedUnitId) return;
    const currentUnitObj = units.find((u) => u.id === selectedUnitId);
    if (!currentUnitObj) return;

    const allowedUnits = filterUnitsForMaterialCategory(selectedCategory, units, effectiveMaterialNameForUnits);
    const isCurrentAllowed = allowedUnits.some((u) => u.id === currentUnitObj.id);

    if (allowedUnits.length > 0 && !isCurrentAllowed) {
      let preferred = allowedUnits[0];
      if (selectedCategory.toUpperCase() === 'EMPAQUE') {
        const nameUpper = effectiveMaterialNameForUnits.toUpperCase();
        if (nameUpper.startsWith('TRIPA')) {
          preferred = findUnitByCanonicalName(allowedUnits, 'METRO') || preferred;
        } else if (nameUpper.startsWith('BOLSA')) {
          preferred = findUnitByCanonicalName(allowedUnits, 'UNIDAD') || preferred;
        }
      }
      if (preferred) {
        setSelectedUnitId(preferred.id);
      }
    }
  }, [selectedCategory, units, selectedUnitId, effectiveMaterialNameForUnits]);

  useEffect(() => {
    if (selectedCategory === 'FRESCA') {
      setIsExempt(true);
    }
  }, [selectedCategory]);

  const purchaseStats: PurchaseStats = useMemo(() => {
    if (priceHistory.length === 0) {
      return {
        timesPurchasedThisMonth: 0,
        lastCost: 0,
        lastCurrency: 'USD',
        trend: 'stable',
        lastPurchaseDate: null,
        lastSupplier: 'Ninguno',
        demand: 'Baja',
        purchase_order_id: null,
      };
    }

    const sorted = [...priceHistory].sort(
      (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    );
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const thisMonthPurchases = sorted.filter((p) => {
      const d = new Date(p.recorded_at);
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    });

    const last = sorted[0];
    const lastCost = last.unit_price;
    const lastCurrency = last.currency || 'USD';
    const lastPurchaseDate = last.recorded_at;
    const lastSupplier = last.suppliers?.name || 'Desconocido';
    const purchase_order_id = last.purchase_order_id || null;

    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (sorted.length > 1) {
      const prev = sorted[1].unit_price;
      if (lastCost > prev) trend = 'up';
      else if (lastCost < prev) trend = 'down';
    }

    const recentPurchasesCount = sorted.filter((p) => {
      const d = new Date(p.recorded_at);
      const diff = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
      return diff <= 60;
    }).length;

    let demand = 'Baja';
    if (recentPurchasesCount > 5) demand = 'Alta';
    else if (recentPurchasesCount > 2) demand = 'Media';

    return {
      timesPurchasedThisMonth: thisMonthPurchases.length,
      lastCost,
      lastCurrency,
      trend,
      lastPurchaseDate,
      lastSupplier,
      demand,
      purchase_order_id,
    };
  }, [priceHistory]);

  const handleSaveChanges = async () => {
    if (!material && !isNew) return;
    const trimmedMaterialName = materialName.trim().toUpperCase();
    if (!trimmedMaterialName) {
      toast.error('El nombre del material es requerido.');
      return;
    }

    try {
      setIsSaving(true);
      const targetUnit = units.find((u) => u.id === selectedUnitId);
      const unitName = targetUnit ? targetUnit.name : 'KILO';

      const unitValidation = isUnitAllowedForMaterialCategory(
        selectedCategory,
        unitName,
        effectiveMaterialNameForUnits
      );
      if (!unitValidation.valid && unitValidation.errorMessage) {
        toast.error(unitValidation.errorMessage);
        return;
      }

      const isTripa =
        specialStructure === 'TRIPAS' ||
        trimmedMaterialName.startsWith('TRIPAS') ||
        trimmedMaterialName.startsWith('TRIPA');
      const isBolsa =
        specialStructure === 'BOLSAS_TERMO' ||
        trimmedMaterialName.startsWith('BOLSAS') ||
        trimmedMaterialName.startsWith('BOLSA');

      if (isTripa && !tripaMedida.trim()) {
        toast.error('El campo Medida es obligatorio para ítems de Tripa.');
        return;
      }

      if (isBolsa && !btMedidaValor.trim()) {
        toast.error('El campo Medida es obligatorio para ítems de Bolsa.');
        return;
      }

      if (!isNew && material && selectedParentId === material.id) {
        toast.error('Un material no puede ser su propio patrón de oro.');
        return;
      }

      const payload = {
        name: trimmedMaterialName,
        category: selectedCategory || null,
        unit_id: selectedUnitId || null,
        unit: unitName,
        is_exempt: selectedCategory === 'FRESCA' ? true : isExempt,
        status: isActive ? 'active' : 'archived',
        is_master: isMasterLocal,
        base_material_id: isMasterLocal ? null : selectedParentId || null,
        color: color.trim() || null,
        brand: brand.trim() || null,
        search_aliases: nameProvided
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
      };

      if (isNew) {
        const newMaterial = await createMaterial({
          ...payload,
          user_id: session?.user?.id || '',
          code: '',
          status: 'active',
        });

        if (newMaterial) {
          toast.success('Material creado correctamente.');
          queryClient.invalidateQueries({ queryKey: ['materialDetail'] });
          navigate(`/material/${newMaterial.id}`);
        } else {
          throw new Error('No se pudo crear el material.');
        }
      } else if (material) {
        await updateMaterial(material.id, payload);
        toast.success('Cambios guardados correctamente.');
        queryClient.invalidateQueries({ queryKey: ['materialDetail', id] });
        queryClient.invalidateQueries({ queryKey: ['materialSuppliers', id] });
      }
    } catch (error) {
      console.error('Error saving material changes:', error);
      toast.error('Ocurrió un error al guardar los cambios.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerarOrdenCompra = () => {
    if (!material) return;
    const targetUnit = units.find((u) => u.id === selectedUnitId);
    clearCart();
    addItem({
      material_id: material.id,
      material_name: material.name || '',
      quantity: 1,
      unit_price: purchaseStats.lastCost || 0,
      unit: targetUnit?.name || material.unit || 'KILO',
      unit_id: selectedUnitId || null,
      is_exempt: selectedCategory === 'FRESCA' ? true : isExempt,
    });
    navigate('/generate-po');
    toast.success('Material agregado a la orden de compra.');
  };

  return {
    id,
    isNew,
    navigate,
    material,
    isLoadingMaterial,
    categories,
    isLoadingCategories,
    suppliers,
    isLoadingSuppliers,
    priceHistory,
    filteredPriceHistory,
    refetchPriceHistory,
    isFetchingPriceHistory,
    materialPOs,
    isLoadingPOs,
    filterPeriod,
    setFilterPeriod,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    handleDownloadPriceHistoryPDF,
    materialName,
    setMaterialName,
    selectedCategory,
    setSelectedCategory,
    selectedUnitId,
    setSelectedUnitId,
    filteredUnits,
    isActive,
    setIsActive,
    isExempt,
    setIsExempt,
    selectedParentId,
    setSelectedParentId,
    selectedParentName,
    setSelectedParentName,
    isMasterLocal,
    setIsMasterLocal,
    showSearch,
    setShowSearch,
    nameProvided,
    setNameProvided,
    color,
    setColor,
    brand,
    setBrand,
    specialStructure,
    setSpecialStructure,
    tripaTipo,
    setTripaTipo,
    tripaMedida,
    setTripaMedida,
    tripaColor,
    setTripaColor,
    tripaMetros,
    setTripaMetros,
    tripaVariaciones,
    setTripaVariaciones,
    btPrefix,
    setBtPrefix,
    btTipo,
    setBtTipo,
    btVariaciones,
    setBtVariaciones,
    btMedidaValor,
    setBtMedidaValor,
    btMedidaUnidad,
    setBtMedidaUnidad,
    btColor,
    setBtColor,
    btMicra,
    setBtMicra,
    btUso,
    setBtUso,
    isSaving,
    isHistoryOpen,
    setIsHistoryOpen,
    activeHistoryTab,
    setActiveHistoryTab,
    isAddSupplierOpen,
    setIsAddSupplierOpen,
    supplierSearchQuery,
    setSupplierSearchQuery,
    filteredSuppliers: allSuppliers,
    selectedSupplierIds,
    setSelectedSupplierIds,
    isAssociating,
    handleOpenAddSupplier,
    handleSaveSupplierAssociations,
    fetchMasterMaterials,
    purchaseStats,
    handleSaveChanges,
    handleGenerarOrdenCompra,
  };
}
