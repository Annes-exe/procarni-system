import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, subDays, startOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
    Legend,
    PieChart,
    Pie,
    Cell
} from 'recharts';
import {
    Calendar as CalendarIcon,
    Filter,
    Download,
    TrendingUp,
    DollarSign,
    ShoppingCart,
    Package,
    ArrowUpRight,
    ArrowDownRight,
    Search,
    BarChart3
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useDebounce } from 'use-debounce';
import { useIsMobile } from '@/hooks/use-mobile';
import { Checkbox } from '@/components/ui/checkbox';

import PriceHistoryDownloadButton from '@/components/PriceHistoryDownloadButton';
import SupplierPriceHistoryDownloadButton from '@/components/SupplierPriceHistoryDownloadButton';
import { normalizeString } from '@/utils/normalization';
import SmartSearch from '@/components/SmartSearch';
import {
    getPurchaseHistoryReport,
    getAllSuppliers,
    getAllMaterialsWithoutFilters,
    searchMaterialsForTrends,
    searchMaterials,
    getPriceHistoryByMaterialId,
    searchMaterialsBySupplier,
    searchSuppliersByMaterial
} from '@/integrations/supabase/data';

import { useNavigate, useSearchParams } from 'react-router-dom';

// --- Analytics Types ---

interface AnalyticsMaterial {
    id: string;
    name: string;
    code?: string | null;
    category?: string | null;
    status?: string | null;
    unit?: string | null;
    search_aliases?: string[] | string | null;
}

interface AnalyticsSupplier {
    id: string;
    name: string;
}

interface AnalyticsDateRange {
    from?: Date;
    to?: Date;
}

interface AnalyticsPurchaseItem {
    id: string;
    order_id?: string;
    material_id?: string | null;
    material_name?: string | null;
    unit_id?: string | null;
    unit?: string | null;
    quantity: number;
    unit_price: number;
    created_at: string;
    materials?: AnalyticsMaterial | null;
    units_of_measure?: { name?: string | null } | null;
    purchase_orders: {
        id: string;
        sequence_number?: number | null;
        currency: string;
        status: string;
        issue_date?: string | null;
        created_at: string;
        suppliers?: { name?: string | null } | null;
    };
}

interface AnalyticsPriceHistoryItem {
    recorded_at: string;
    unit_price: number;
    currency?: string | null;
    unit?: string | null;
    purchase_order_id?: string | null;
    units_of_measure?: { name?: string | null } | null;
    materials?: { name?: string | null; unit?: string | null } | null;
    suppliers?: { name?: string | null } | null;
}

interface PriceSpikeItem {
    materialId: string;
    name: string;
    changePercent: number;
    latestPrice: number;
    prevPrice: number;
    orderId?: string | null;
    date?: string | null;
}

interface PriceVariationRow {
    material: string;
    currentPrice: number;
    previousPrice: number;
    change: number;
    percent: number;
    date: string;
    supplier?: string | null;
    isNew?: boolean;
    orderId?: string | null;
}

interface TopSupplierEntry {
    name: string;
    value: number;
    orderCount: number;
    lastDate: string | null;
    lastOrderId: string | null;
}

interface KpiCardProps {
    title: string;
    value: string | number;
    prefix?: string;
    isCurrency?: boolean;
    icon: React.ReactNode;
    colorClass?: string;
}

interface CustomTooltipProps {
    active?: boolean;
    payload?: Array<{ value: number }>;
    label?: string;
    currency: string;
}

// --- Sub-components (Defined before main component) ---

const KpiCard = ({ title, value, prefix = '', isCurrency = true, icon, colorClass }: KpiCardProps) => {
    return (
        <Card className="bg-white/90 backdrop-blur-xl border border-slate-100/90 shadow-lg shadow-slate-200/40 ring-1 ring-white rounded-3xl p-5 hover:shadow-xl transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-0 pb-2">
                <CardTitle className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {title}
                </CardTitle>
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    {icon}
                </div>
            </CardHeader>
            <CardContent className="p-0 pt-2">
                <div className={cn("text-2xl font-extrabold tracking-tight text-procarni-dark font-mono", colorClass)}>
                    {prefix}{typeof value === 'number' ? value.toLocaleString('en-US', { minimumFractionDigits: isCurrency ? 2 : 0, maximumFractionDigits: isCurrency ? 2 : 0 }) : value}
                </div>
            </CardContent>
        </Card>
    );
};

const CustomTooltip = ({ active, payload, label, currency }: CustomTooltipProps) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white/90 backdrop-blur-md p-3 border border-gray-200 rounded-lg shadow-lg">
                <p className="text-xs font-semibold text-gray-500 mb-1">{label}</p>
                <p className="text-sm font-bold text-gray-900">
                    {currency === 'USD' ? '$' : 'Bs'}{payload[0].value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
            </div>
        );
    }
    return null;
};

// Price Variation Component (Complex logic separated)
const PriceVariationTab = ({ materials, currency, dateRange, selectedSupplierId, selectedMaterialIds, setSelectedMaterialIds, filteredData, hasActiveSearch, globalSearchQuery }: { materials: AnalyticsMaterial[], currency: string, dateRange: AnalyticsDateRange, selectedSupplierId: string, selectedMaterialIds: string[], setSelectedMaterialIds: React.Dispatch<React.SetStateAction<string[]>>, filteredData: AnalyticsPurchaseItem[], hasActiveSearch?: boolean, globalSearchQuery?: string }) => {
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const [localNames, setLocalNames] = useState<Record<string, string>>({});
    const [categoryFilter, setCategoryFilter] = useState('Todas');
    const [searchLocal, setSearchLocal] = useState('');

    const categories = useMemo(() => {
        const cats = new Set<string>();
        materials.forEach((m) => {
            if (m.category) {
                cats.add(m.category.trim());
            }
        });
        return ['Todas', ...Array.from(cats)];
    }, [materials]);

    const [debouncedSearchLocal] = useDebounce(searchLocal, 300);
    const activeSearchQuery = debouncedSearchLocal.trim() || globalSearchQuery?.trim() || '';

    // Fetch materials dynamically with 100-limit cap based on filters
    const { data: searchResults = [] } = useQuery({
        queryKey: ['trendMaterialsSearch', activeSearchQuery, categoryFilter],
        queryFn: () => searchMaterialsForTrends(activeSearchQuery, categoryFilter),
        enabled: true,
        staleTime: 60 * 1000,
    });

    const filteredMaterialsList = useMemo(() => {
        const list = [...searchResults];
        
        // Always ensure currently selected materials are in the checklist so they can be deselected
        selectedMaterialIds.forEach(id => {
            if (!list.some(m => m.id === id)) {
                const name = localNames[id] || materials.find((m) => m.id === id)?.name || 'Material';
                const foundMat = materials.find((m) => m.id === id);
                list.push({ 
                    id, 
                    name, 
                    category: foundMat?.category || '', 
                    status: foundMat?.status || 'active' 
                });
            }
        });
        
        return list;
    }, [searchResults, selectedMaterialIds, localNames, materials]);

    const toggleMaterial = (id: string, name: string) => {
        if (selectedMaterialIds.includes(id)) {
            setSelectedMaterialIds(selectedMaterialIds.filter(x => x !== id));
        } else {
            if (selectedMaterialIds.length >= 5) return;
            setLocalNames(prev => ({ ...prev, [id]: name }));
            setSelectedMaterialIds([...selectedMaterialIds, id]);
        }
    };

    const priceSpikes = useMemo(() => {
        // Group by material_id AND unit_id (or unit_name)
        // Key format: `${materialId}_${unitId}`
        const matUnitHistory: Record<string, AnalyticsPurchaseItem[]> = {};
        filteredData.forEach((item) => {
            const matId = item.material_id;
            if (!matId) return;
            const unitKey = item.unit_id || item.units_of_measure?.name || 'default';
            const key = `${matId}_${unitKey}`;
            if (!matUnitHistory[key]) matUnitHistory[key] = [];
            matUnitHistory[key].push(item);
        });

        const spikes: PriceSpikeItem[] = [];
        Object.entries(matUnitHistory).forEach(([key, items]) => {
            const [matId] = key.split('_');
            const sorted = items.sort((a, b) => {
                const dateA = a.purchase_orders?.issue_date ? new Date(a.purchase_orders.issue_date + 'T12:00:00') : new Date(a.purchase_orders?.created_at || a.created_at);
                const dateB = b.purchase_orders?.issue_date ? new Date(b.purchase_orders.issue_date + 'T12:00:00') : new Date(b.purchase_orders?.created_at || b.created_at);
                return dateB.getTime() - dateA.getTime();
            });

            if (sorted.length >= 2) {
                const latest = sorted[0];
                const previous = sorted[1];
                const latestPrice = latest.unit_price;
                const prevPrice = previous.unit_price;
                if (prevPrice > 0) {
                    const changePercent = ((latestPrice - prevPrice) / prevPrice) * 100;
                    if (changePercent > 0.01) {
                        const unitName = latest.units_of_measure?.name || '';
                        const displayName = unitName ? `${latest.materials?.name || 'Desconocido'} (${unitName})` : (latest.materials?.name || 'Desconocido');
                        spikes.push({
                            materialId: matId,
                            name: displayName,
                            changePercent,
                            latestPrice,
                            prevPrice,
                            date: latest.purchase_orders?.issue_date || latest.purchase_orders?.created_at || latest.created_at,
                            supplier: latest.purchase_orders?.suppliers?.name || 'Desconocido'
                        });
                    }
                }
            }
        });

        return spikes.sort((a, b) => b.changePercent - a.changePercent).slice(0, 5);
    }, [filteredData]);

    const addMaterialToTrend = (id: string, name: string) => {
        if (!selectedMaterialIds.includes(id)) {
            setLocalNames(prev => ({ ...prev, [id]: name }));
            if (selectedMaterialIds.length >= 5) {
                setSelectedMaterialIds([...selectedMaterialIds.slice(1), id]);
            } else {
                setSelectedMaterialIds([...selectedMaterialIds, id]);
            }
        }
    };

    const { data: priceHistory = [] } = useQuery({
        queryKey: ['priceTrends', selectedMaterialIds, currency],
        queryFn: async () => {
            if (selectedMaterialIds.length === 0) return [];
            const promises = selectedMaterialIds.map(id => getPriceHistoryByMaterialId(id));
            const results = await Promise.all(promises);
            return results;
        },
        enabled: selectedMaterialIds.length > 0
    });

    const chartSeries = useMemo(() => {
        if (!priceHistory || priceHistory.length === 0) return [];
        const series = new Set<string>();
        (priceHistory as AnalyticsPriceHistoryItem[][]).forEach((historyList, index) => {
            const requestedMatName = materials.find((m) => m.id === selectedMaterialIds[index])?.name || 'Material';
            
            historyList.forEach((item) => {
                if (item.currency !== currency) return;
                const unit = item.units_of_measure?.name || item.unit || item.materials?.unit || 'Und';
                series.add(`${requestedMatName} (${unit})`);
            });
        });
        return Array.from(series);
    }, [priceHistory, currency, materials, selectedMaterialIds]);

    const chartData = useMemo(() => {
        if (!priceHistory || priceHistory.length === 0) return [];
        type ChartPoint = { date: string; [seriesKey: string]: string | number };
        const dateMap: Record<string, ChartPoint> = {};

        (priceHistory as AnalyticsPriceHistoryItem[][]).forEach((historyList, index) => {
            const requestedMatName = materials.find((m) => m.id === selectedMaterialIds[index])?.name || 'Material';
            
            historyList.forEach((item) => {
                if (item.currency !== currency) return;
                const unit = item.units_of_measure?.name || item.unit || item.materials?.unit || 'Und';
                const seriesKey = `${requestedMatName} (${unit})`;
                
                const ts = item.recorded_at;
                if (!dateMap[ts]) dateMap[ts] = { date: ts };
                dateMap[ts][seriesKey] = item.unit_price;
            });
        });
        // Sort by ISO timestamp string
        return Object.values(dateMap).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [priceHistory, currency, materials, selectedMaterialIds]);

    // Calculate Variation Data for Table
    const variationTableData = useMemo(() => {
        if (!priceHistory || priceHistory.length === 0) return [];
        
        // Group all history by seriesKey
        const seriesHistory: Record<string, AnalyticsPriceHistoryItem[]> = {};
        
        (priceHistory as AnalyticsPriceHistoryItem[][]).forEach((historyList, index) => {
            const matId = selectedMaterialIds[index];
            const m = materials.find((mat) => mat.id === matId);
            // Fallback: Use localNames or name from history records if not found in materials prop
            const requestedMatName = m?.name || localNames[matId] || historyList[0]?.materials?.name || 'Material';
            
            historyList.forEach((item) => {
                if (item.currency !== currency) return;
                const unit = item.units_of_measure?.name || item.unit || item.materials?.unit || 'Und';
                const seriesKey = `${requestedMatName} (${unit})`;
                
                if (!seriesHistory[seriesKey]) seriesHistory[seriesKey] = [];
                seriesHistory[seriesKey].push(item);
            });
        });

        const variations: PriceVariationRow[] = [];
        Object.entries(seriesHistory).forEach(([seriesKey, history]) => {
            const sorted = history.sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
            
            if (sorted.length >= 2) {
                const latest = sorted[0];
                const previous = sorted[1];
                const change = latest.unit_price - previous.unit_price;
                const percent = (change / previous.unit_price) * 100;

                variations.push({
                    material: seriesKey,
                    currentPrice: latest.unit_price,
                    previousPrice: previous.unit_price,
                    change: change,
                    percent: percent,
                    date: latest.recorded_at,
                    supplier: latest.suppliers?.name,
                    orderId: latest.purchase_order_id
                });
            } else if (sorted.length === 1) {
                const latest = sorted[0];
                variations.push({
                    material: seriesKey,
                    currentPrice: latest.unit_price,
                    previousPrice: 0,
                    change: 0,
                    percent: 0,
                    date: latest.recorded_at,
                    supplier: latest.suppliers?.name,
                    isNew: true,
                    orderId: latest.purchase_order_id
                });
            }
        });
        
        return variations.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [priceHistory, currency, materials, selectedMaterialIds]);

    const searchMaterialsLocal = async (query: string) => {
        // Use the database RPC search to find all materials (including those without history)
        const dbResults = await searchMaterials(query);
        
        let base = dbResults.map((m) => ({ 
            id: m.id, 
            name: m.name,
            code: m.code,
            search_aliases: m.search_aliases || []
        }));

        if (selectedSupplierId !== 'all') {
            const supplierMaterials = await searchMaterialsBySupplier(selectedSupplierId, '');
            const supplierMatIds = new Set(supplierMaterials.map(m => m.id));
            base = base.filter(m => supplierMatIds.has(m.id));
        }

        return base;
    };

    const COLORS = ['#D32F2F', '#1976D2', '#388E3C', '#FBC02D', '#7B1FA2'];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Card: Price Trend (Line Chart) */}
                <Card className="border-gray-200 shadow-sm bg-white lg:col-span-2">
                    <CardHeader>
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                                <CardTitle className="text-lg font-semibold text-gray-800">Tendencia de Precios</CardTitle>
                                <CardDescription>Comparativa de costos unitarios en el tiempo.</CardDescription>
                            </div>
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
                                {selectedMaterialIds.length === 1 && (
                                    <PriceHistoryDownloadButton
                                        materialId={selectedMaterialIds[0]}
                                        materialName={materials.find((m) => m.id === selectedMaterialIds[0])?.name || 'Material'}
                                        variant="outline"
                                        className="w-full sm:w-auto shadow-sm"
                                    />
                                )}
                                {hasActiveSearch && (
                                    <span className="text-[10px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200/50 font-medium">
                                        Filtrado por búsqueda global
                                    </span>
                                )}
                                <div className="w-full sm:w-auto">
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className="w-full sm:w-auto shadow-sm flex items-center gap-2 h-9">
                                                <Filter className="h-4 w-4" />
                                                Seleccionar Materiales ({selectedMaterialIds.length}/5)
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[300px] p-4 space-y-4" align="end">
                                            <div className="space-y-2">
                                                <h4 className="font-semibold text-sm text-gray-800">Filtrar Materiales</h4>
                                                <Input
                                                    type="text"
                                                    placeholder="Buscar por nombre..."
                                                    value={searchLocal}
                                                    onChange={(e) => setSearchLocal(e.target.value)}
                                                    className="h-8 text-xs bg-white"
                                                />
                                            </div>
                                            
                                            <div className="space-y-1.5">
                                                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Categoría</span>
                                                <div className="flex gap-1 overflow-x-auto pb-1 max-w-full scrollbar-thin">
                                                    {categories.map((cat) => (
                                                        <Button
                                                            key={cat}
                                                            variant={categoryFilter === cat ? "default" : "outline"}
                                                            size="sm"
                                                            className="h-6 px-2 text-[10px] capitalize shrink-0 rounded-full"
                                                            onClick={() => setCategoryFilter(cat)}
                                                        >
                                                            {cat}
                                                        </Button>
                                                    ))}
                                                </div>
                                            </div>

                                            <Separator className="my-1" />

                                            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                                {filteredMaterialsList.map((m) => {
                                                    const isChecked = selectedMaterialIds.includes(m.id);
                                                    const isDisabled = !isChecked && selectedMaterialIds.length >= 5;
                                                    return (
                                                        <div key={m.id} className="flex items-center space-x-2 py-1">
                                                            <Checkbox
                                                                id={`mat-trend-${m.id}`}
                                                                checked={isChecked}
                                                                disabled={isDisabled}
                                                                onCheckedChange={() => toggleMaterial(m.id, m.name)}
                                                            />
                                                            <label
                                                                htmlFor={`mat-trend-${m.id}`}
                                                                className={cn(
                                                                    "text-xs font-medium cursor-pointer select-none truncate flex-1",
                                                                    isDisabled ? "text-gray-400 cursor-not-allowed" : "text-gray-700"
                                                                )}
                                                                title={m.name}
                                                            >
                                                                {m.name}
                                                            </label>
                                                        </div>
                                                    );
                                                })}
                                                {filteredMaterialsList.length === 0 && (
                                                    <p className="text-[11px] text-gray-400 italic text-center py-4">No hay materiales que coincidan.</p>
                                                )}
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-2">
                            {selectedMaterialIds.map((id, idx) => {
                                const m = materials.find((mat) => mat.id === id);
                                return (
                                    <Badge key={id} variant="secondary" className="gap-1 pl-2 pr-1 py-1" style={{ backgroundColor: COLORS[idx % COLORS.length] + '20', color: COLORS[idx % COLORS.length] }}>
                                        {m?.name || localNames[id] || 'Material'}
                                        <button onClick={() => setSelectedMaterialIds(prev => prev.filter(x => x !== id))} className="ml-1 hover:bg-black/10 rounded-full p-0.5">
                                            <ArrowDownRight className="h-3 w-3 rotate-45" />
                                        </button>
                                    </Badge>
                                )
                            })}
                        </div>
                    </CardHeader>
                    <CardContent className="p-2 sm:p-6">
                        <div className={cn("w-full mt-4", isMobile ? "h-[300px]" : "h-[400px]")}>
                            {selectedMaterialIds.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed rounded-lg">
                                    <TrendingUp className="h-8 w-8 mb-2 opacity-50" />
                                    <p>Selecciona materiales para comparar sus precios</p>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                        <XAxis
                                            dataKey="date"
                                            stroke="#9ca3af"
                                            fontSize={12}
                                            tickLine={false}
                                            axisLine={false}
                                            tickFormatter={(str) => {
                                                try {
                                                    return format(parseISO(str), 'dd/MM/yy', { locale: es });
                                                } catch (e) {
                                                    return str;
                                                }
                                            }}
                                        />
                                        <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip
                                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                            labelFormatter={(label) => {
                                                try {
                                                    return format(parseISO(label), 'PPP p', { locale: es });
                                                } catch (e) {
                                                    return label;
                                                }
                                            }}
                                        />
                                        <Legend />
                                        {chartSeries.map((seriesKey, idx) => (
                                            <Line
                                                key={seriesKey}
                                                type="monotone"
                                                dataKey={seriesKey}
                                                stroke={COLORS[idx % COLORS.length]}
                                                strokeWidth={2}
                                                dot={{ r: 3 }}
                                                activeDot={{ r: 6 }}
                                                connectNulls
                                            />
                                        ))}
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Right Card: Critical Price Spikes */}
                <Card className="border-gray-200 shadow-sm bg-white lg:col-span-1 flex flex-col overflow-hidden">
                    <CardHeader className="pb-4">
                        <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-procarni-primary" />
                            Alzas Críticas
                        </CardTitle>
                        <CardDescription>
                            Mayores aumentos de precio en la última compra del periodo.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto pr-1 pt-0">
                        {priceSpikes.length === 0 ? (
                            <div className="h-full min-h-[250px] flex flex-col items-center justify-center text-gray-400 text-sm italic border-2 border-dashed rounded-lg border-gray-100 p-4 text-center">
                                No se detectaron alzas de precio para los materiales comprados en este periodo.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {priceSpikes.map((spike) => (
                                    <div key={spike.materialId} className="p-3 bg-gray-50/50 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors flex flex-col gap-2">
                                        <div className="flex justify-between items-start gap-2">
                                            <div className="max-w-[70%]">
                                                <h4 className="font-semibold text-procarni-dark text-xs truncate" title={spike.name}>
                                                    {spike.name}
                                                </h4>
                                                <p className="text-[10px] text-gray-400 truncate mt-0.5">{spike.supplier}</p>
                                            </div>
                                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-[10px] py-0.5 px-1.5 font-bold flex-shrink-0">
                                                +{spike.changePercent.toFixed(1)}%
                                            </Badge>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <div className="text-gray-500">
                                                <span className="font-mono text-gray-400 line-through mr-1 text-[11px]">
                                                    {currency === 'USD' ? '$' : 'Bs'}{spike.prevPrice.toFixed(2)}
                                                </span>
                                                <span className="font-mono font-bold text-procarni-dark text-xs">
                                                    {currency === 'USD' ? '$' : 'Bs'}{spike.latestPrice.toFixed(2)}
                                                </span>
                                            </div>
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                className="h-6 px-2 text-[10px] text-procarni-primary hover:text-procarni-primary/80 hover:bg-procarni-primary/5 flex items-center gap-1 font-semibold"
                                                onClick={() => addMaterialToTrend(spike.materialId, spike.name)}
                                            >
                                                Ver tendencia
                                                <ArrowUpRight className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Variation Table */}
            <Card className="bg-white/80 backdrop-blur-xl border border-slate-100 shadow-xl shadow-gray-200/50 ring-1 ring-white rounded-3xl p-6 overflow-hidden">
                <CardHeader className="p-0 pb-4 border-b border-slate-100 mb-4">
                    <CardTitle className="text-lg font-bold text-procarni-dark">Variación de Precios Reciente</CardTitle>
                    <CardDescription className="text-xs text-slate-500 font-medium">
                        Comparativa de precios actuales versus anteriores en las últimas compras.
                    </CardDescription>
                </CardHeader>
                <div className="rounded-2xl border border-slate-100 overflow-hidden bg-white shadow-sm">
                    {isMobile ? (
                        <div className="divide-y divide-slate-100">
                            {variationTableData.map((item, idx) => (
                                <div 
                                    key={idx} 
                                    className="p-4 space-y-3 hover:bg-slate-50/60 transition-colors cursor-pointer"
                                    onClick={() => item.orderId && navigate(`/purchase-orders/${item.orderId}`)}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="space-y-1 max-w-[70%]">
                                            <h4 className="font-bold text-procarni-dark text-sm leading-tight">{item.material}</h4>
                                            <p className="text-xs text-slate-500 font-medium truncate">{item.supplier}</p>
                                        </div>
                                        {item.isNew ? (
                                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-bold">Nuevo</Badge>
                                        ) : (
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    "text-[10px] font-bold",
                                                    item.change > 0 ? "bg-red-50 text-red-700 border-red-200" :
                                                        item.change < 0 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                                            "bg-slate-50 text-slate-700 border-slate-200"
                                                )}
                                            >
                                                {item.change > 0 && '+'}{item.percent.toFixed(1)}%
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="flex justify-between items-end text-xs">
                                        <div className="space-y-1">
                                            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Precio</p>
                                            <div className="flex items-baseline gap-2">
                                                <span className="font-mono font-bold text-procarni-dark">
                                                    {currency === 'USD' ? '$' : 'Bs'}{item.currentPrice.toFixed(2)}
                                                </span>
                                                {!item.isNew && (
                                                    <span className="font-mono text-xs text-slate-400 line-through">
                                                        {currency === 'USD' ? '$' : 'Bs'}{item.previousPrice.toFixed(2)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="flex items-center justify-end gap-1 text-slate-500 text-xs font-mono">
                                                <CalendarIcon className="h-3 w-3" />
                                                {format(new Date(item.date), 'dd/MM/yy')}
                                            </div>
                                            {item.orderId && <p className="text-[10px] text-procarni-primary font-bold mt-1">Ver Orden <ArrowUpRight className="inline h-2.5 w-2.5" /></p>}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {variationTableData.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                                    <div className="bg-slate-100 text-slate-400 p-4 rounded-full mb-4 ring-8 ring-slate-50/50">
                                        <Search className="h-8 w-8" />
                                    </div>
                                    <h3 className="text-base font-bold text-slate-800">No hay variaciones seleccionadas</h3>
                                    <p className="text-xs text-slate-500 max-w-sm mt-1">
                                        Selecciona materiales para ver sus variaciones de precio en el gráfico y tabla.
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-slate-50/80 border-b border-slate-100">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 pl-4 py-3.5">Material</TableHead>
                                    <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Proveedor</TableHead>
                                    <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Precio Actual</TableHead>
                                    <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Precio Anterior</TableHead>
                                    <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Variación</TableHead>
                                    <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 pr-4 py-3.5">Fecha</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {variationTableData.map((item, idx) => (
                                    <TableRow
                                        key={idx}
                                        className={cn("hover:bg-slate-50/60 transition-colors border-b border-slate-50 group", item.orderId && "cursor-pointer")}
                                        onClick={() => item.orderId && navigate(`/purchase-orders/${item.orderId}`)}
                                    >
                                        <TableCell className="pl-4 py-3.5 font-bold text-procarni-dark text-sm">{item.material}</TableCell>
                                        <TableCell className="py-3.5 text-slate-600 text-xs font-medium">{item.supplier}</TableCell>
                                        <TableCell className="py-3.5 text-right font-mono font-bold text-xs text-procarni-dark">
                                            {currency === 'USD' ? '$' : 'Bs'}{item.currentPrice.toFixed(2)}
                                        </TableCell>
                                        <TableCell className="py-3.5 text-right font-mono text-xs text-slate-400">
                                            {item.isNew ? '—' : `${currency === 'USD' ? '$' : 'Bs'}${item.previousPrice.toFixed(2)}`}
                                        </TableCell>
                                        <TableCell className="py-3.5 text-right">
                                            {item.isNew ? (
                                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-bold">Nuevo</Badge>
                                            ) : (
                                                <Badge
                                                    variant="outline"
                                                    className={cn(
                                                        "text-[10px] font-bold",
                                                        item.change > 0 ? "bg-red-50 text-red-700 border-red-200" :
                                                            item.change < 0 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                                                "bg-slate-50 text-slate-700 border-slate-200"
                                                    )}
                                                >
                                                    {item.change > 0 && '+'}{item.percent.toFixed(1)}%
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="pr-4 py-3.5 text-right text-xs text-slate-600 font-mono">
                                            <div className="flex items-center justify-end gap-1">
                                                {format(new Date(item.date), 'dd/MM/yy')}
                                                {item.orderId && <ArrowUpRight className="h-3 w-3 text-slate-400" />}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {variationTableData.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-32 text-center text-slate-500 text-xs">
                                            Selecciona materiales para ver sus variaciones.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </div>
            </Card>
        </div>
    );
};

// --- Main Component ---
const ReportsAnalytics = () => {
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTab = searchParams.get('tab') || 'search';
    const materialIdFromUrl = searchParams.get('materialId');

    // --- Global State ---
    const [date, setDate] = useState<{ from: Date | undefined; to: Date | undefined }>({
        from: undefined,
        to: undefined,
    });
    const [dateFilterType, setDateFilterType] = useState<'range' | 'single'>('range');
    const [singleDate, setSingleDate] = useState<Date | undefined>(undefined);
    
    const hasActiveDateFilter = useMemo(() => {
        if (dateFilterType === 'single') {
            return !!singleDate;
        }
        return !!(date.from || date.to);
    }, [dateFilterType, date, singleDate]);

    const clearDates = () => {
        setSingleDate(undefined);
        setDate({ from: undefined, to: undefined });
    };

    const [selectedSupplierId, setSelectedSupplierId] = useState<string>('all');
    const [currency, setCurrency] = useState<'USD' | 'VES'>('USD');
    const [selectedMaterialsForTrend, setSelectedMaterialsForTrend] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery] = useDebounce(searchQuery, 400);
    const [activeTab, setActiveTab] = useState<string>(initialTab);
    const [onlyRawMaterials, setOnlyRawMaterials] = useState<boolean>(false);



    // Handle tab change and update URL
    const handleTabChange = (value: string) => {
        setActiveTab(value);
        setSearchParams(params => {
            params.set('tab', value);
            return params;
        });
    };

    // --- Data Fetching ---

    // 1. Suppliers for Dropdown
    const { data: suppliers = [] } = useQuery({
        queryKey: ['allSuppliers'],
        queryFn: getAllSuppliers,
    });

    const selectedSupplierName = useMemo(() => {
        if (selectedSupplierId === 'all') return 'Todos los proveedores';
        return (suppliers as AnalyticsSupplier[]).find((s) => s.id === selectedSupplierId)?.name || '';
    }, [selectedSupplierId, suppliers]);

    const searchSuppliersLocal = async (query: string) => {
        const q = query.toLowerCase();
        let base = (suppliers as AnalyticsSupplier[]).map((s) => ({ id: s.id, name: s.name }));

        if (selectedMaterialsForTrend.length > 0) {
            let allowedSupplierIds = new Set<string>();
            for (const matId of selectedMaterialsForTrend) {
                const sups = await searchSuppliersByMaterial(matId, '');
                sups.forEach(s => allowedSupplierIds.add(s.id));
            }
            base = base.filter(s => allowedSupplierIds.has(s.id));
        }

        const results = [{ id: 'all', name: 'Todos los proveedores' }, ...base];
        if (!q) return results;
        return results.filter((s) => s.name.toLowerCase().includes(q));
    };

    // 2. Materials for Trends
    const { data: materials = [] } = useQuery({
        queryKey: ['allMaterials'],
        queryFn: getAllMaterialsWithoutFilters,
    });

    const searchedMaterialIds = useMemo(() => {
        if (!debouncedSearchQuery.trim()) return [];
        const query = normalizeString(debouncedSearchQuery);
        return (materials as AnalyticsMaterial[])
            .filter((m) => {
                const nameMatch = normalizeString(m.name || '').includes(query);
                const codeMatch = normalizeString(m.code || '').includes(query);
                const aliasMatch = Array.isArray(m.search_aliases)
                    ? m.search_aliases.some((alias: string) => normalizeString(alias).includes(query))
                    : (typeof m.search_aliases === 'string'
                        ? normalizeString(m.search_aliases).includes(query)
                        : false);
                return nameMatch || codeMatch || aliasMatch;
            })
            .map((m) => m.id);
    }, [materials, debouncedSearchQuery]);

    // Effect to handle URL parameters for deep linking
    React.useEffect(() => {
        if (materialIdFromUrl && !selectedMaterialsForTrend.includes(materialIdFromUrl)) {
            setSelectedMaterialsForTrend(prev => {
                if (prev.includes(materialIdFromUrl)) return prev;
                // Add to trend if not already there, applying the same limit of 5
                if (prev.length >= 5) {
                    return [...prev.slice(1), materialIdFromUrl];
                }
                return [...prev, materialIdFromUrl];
            });
        }
    }, [materialIdFromUrl]);



    const effectiveStartDate = dateFilterType === 'single' ? singleDate : date.from;
    const effectiveEndDate = dateFilterType === 'single' ? singleDate : date.to;

    // 3. Main Purchase Data (Reports)
    const { data: purchaseData = [], isLoading: isLoadingPurchases } = useQuery({
        queryKey: ['reportsPurchases', dateFilterType, effectiveStartDate, effectiveEndDate, selectedSupplierId, debouncedSearchQuery],
        queryFn: () => getPurchaseHistoryReport({
            startDate: effectiveStartDate,
            endDate: effectiveEndDate,
            supplierId: selectedSupplierId === 'all' ? undefined : selectedSupplierId,
            searchTerm: debouncedSearchQuery.trim() || undefined,
        }),
    });

    // Helper function to safely get the date of a purchase order item for display/sorting/grouping
    const getPurchaseOrderDate = (item: AnalyticsPurchaseItem): Date => {
        if (item.purchase_orders?.issue_date) {
            return new Date(item.purchase_orders.issue_date + 'T12:00:00');
        }
        return new Date(item.purchase_orders?.created_at || item.created_at);
    };

    // --- Traceability & Transformations ---

    // Filter by currency directly on the data for calculations
    const filteredData = useMemo(() => {
        return (purchaseData as AnalyticsPurchaseItem[])
            .filter((item) => {
                if (onlyRawMaterials) {
                    const category = (item.materials?.category || '').toLowerCase().trim();
                    if (!['seca', 'fresca', 'empaque', 'secas', 'frescas', 'empaques'].includes(category)) return false;
                }
                return (
                    item.purchase_orders.currency === currency &&
                    ['Approved', 'Archived', 'Credit', 'Paid', 'ToPay', 'Received'].includes(item.purchase_orders.status)
                );
            })
            .sort((a, b) => getPurchaseOrderDate(b).getTime() - getPurchaseOrderDate(a).getTime());
    }, [purchaseData, currency, onlyRawMaterials]);

    // Unified data without currency filtering for Detailed History (Buscador)
    const unifiedFilteredData = useMemo(() => {
        return (purchaseData as AnalyticsPurchaseItem[])
            .filter((item) => {
                if (onlyRawMaterials) {
                    const category = (item.materials?.category || '').toLowerCase().trim();
                    if (!['seca', 'fresca', 'empaque', 'secas', 'frescas', 'empaques'].includes(category)) return false;
                }
                return ['Approved', 'Archived', 'Credit', 'Paid', 'ToPay', 'Received'].includes(item.purchase_orders.status);
            })
            .sort((a, b) => getPurchaseOrderDate(b).getTime() - getPurchaseOrderDate(a).getTime());
    }, [purchaseData, onlyRawMaterials]);

    const kpis = useMemo(() => {
        const totalSpend = filteredData.reduce((acc, item) => acc + (item.unit_price * item.quantity), 0);

        // Count unique orders using order_id from purchase_order_items
        const uniqueOrders = new Set(filteredData.map((item) => item.order_id)).size;

        const avgOrderValue = uniqueOrders > 0 ? totalSpend / uniqueOrders : 0;

        // Top Material
        const matGroups: Record<string, number> = {};
        filteredData.forEach((item) => {
            const name = item.materials?.name || item.material_name || 'Desconocido';
            matGroups[name] = (matGroups[name] || 0) + (item.unit_price * item.quantity);
        });
        const topMat = Object.entries(matGroups).sort((a, b) => b[1] - a[1])[0];

        return {
            totalSpend,
            totalOrders: uniqueOrders,
            avgOrderValue,
            topMaterial: topMat ? topMat[0] : '-',
            topMaterialSpend: topMat ? topMat[1] : 0
        };
    }, [filteredData]);

    // Tab 1: Cash Flow Data (Monthly)
    const cashFlowData = useMemo(() => {
        const months: Record<string, number> = {};
        filteredData.forEach((item) => {
            const m = format(getPurchaseOrderDate(item), 'MMM', { locale: es });
            months[m] = (months[m] || 0) + (item.unit_price * item.quantity);
        });
        return Object.entries(months).map(([name, value]) => ({ name, value }));
    }, [filteredData]);

    // Spend by Material Category (Donut Chart)
    const categorySpendData = useMemo(() => {
        const categories: Record<string, number> = {};
        filteredData.forEach((item) => {
            const cat = item.materials?.category || 'Sin Categoría';
            categories[cat] = (categories[cat] || 0) + (item.unit_price * item.quantity);
        });
        return Object.entries(categories)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }, [filteredData]);

    // Tab 3: Top Suppliers Data
    const topSuppliersData = useMemo<TopSupplierEntry[]>(() => {
        const grouped: Record<string, { value: number, orderCount: number, lastDate: string | null, lastOrderId: string | null }> = {};
        filteredData.forEach((item) => {
            const supName = item.purchase_orders.suppliers?.name || 'Desconocido';
            if (!grouped[supName]) {
                grouped[supName] = { value: 0, orderCount: 0, lastDate: null, lastOrderId: null };
            }
            grouped[supName].value += (item.unit_price * item.quantity);
            grouped[supName].orderCount += 1;

            // Update last date
            const itemDate = getPurchaseOrderDate(item);
            if (!grouped[supName].lastDate || itemDate > new Date(grouped[supName].lastDate!)) {
                grouped[supName].lastDate = itemDate.toISOString();
                grouped[supName].lastOrderId = item.purchase_orders?.id;
            }
        });
        return Object.entries(grouped)
            .sort((a, b) => b[1].value - a[1].value) // Sort by Value
            .slice(0, 10) // Top 10
            .map(([name, stats]) => ({ name, ...stats }));
    }, [filteredData]);

    const concentrationMetrics = useMemo(() => {
        const total = kpis.totalSpend || 1;
        const top3Spend = topSuppliersData.slice(0, 3).reduce((acc, item) => acc + item.value, 0);
        const top3Percent = (top3Spend / total) * 100;

        const allSuppliersSpend: Record<string, number> = {};
        filteredData.forEach((item) => {
            const supName = item.purchase_orders.suppliers?.name || 'Desconocido';
            allSuppliersSpend[supName] = (allSuppliersSpend[supName] || 0) + (item.unit_price * item.quantity);
        });

        let hhi = 0;
        Object.values(allSuppliersSpend).forEach((spend) => {
            const share = (spend / total) * 100;
            hhi += share * share;
        });

        let riskLevel: 'Bajo' | 'Moderado' | 'Alto' = 'Bajo';
        let badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        let riskDesc = 'El gasto está diversificado de manera segura entre múltiples proveedores, reduciendo el riesgo de la cadena de suministro.';

        if (hhi > 2500) {
            riskLevel = 'Alto';
            badgeColor = 'bg-red-50 text-red-700 border-red-200';
            riskDesc = 'Existe una dependencia crítica de muy pocos proveedores clave (HHI elevado). Considere calificar nuevos proveedores para mitigar riesgos operativos.';
        } else if (hhi >= 1500) {
            riskLevel = 'Moderado';
            badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
            riskDesc = 'La concentración es moderada. Es recomendable tener opciones de respaldo contratadas para mitigar posibles demoras o aumentos inesperados.';
        }

        return {
            top3Percent,
            hhi,
            riskLevel,
            badgeColor,
            riskDesc
        };
    }, [topSuppliersData, kpis.totalSpend, filteredData]);

    // Tab Search: Filtering and Frequency
    const searchResults = useMemo(() => {
        let results = unifiedFilteredData;
        if (searchQuery.trim()) {
            const query = normalizeString(searchQuery);
            results = results.filter((item) => {
                const nameMatch = normalizeString(item.materials?.name || '').includes(query);
                const codeMatch = normalizeString(item.materials?.code || '').includes(query);
                const itemMaterialNameMatch = normalizeString(item.material_name || '').includes(query);
                const supplierMatch = normalizeString(item.purchase_orders?.suppliers?.name || '').includes(query);
                const aliasMatch = Array.isArray(item.materials?.search_aliases)
                    ? item.materials.search_aliases.some((alias: string) => normalizeString(alias).includes(query))
                    : (typeof item.materials?.search_aliases === 'string'
                        ? normalizeString(item.materials.search_aliases).includes(query)
                        : false);
                return nameMatch || codeMatch || itemMaterialNameMatch || supplierMatch || aliasMatch;
            });
        }
        return results;
    }, [unifiedFilteredData, searchQuery]);

    const materialFrequencies = useMemo(() => {
        const freqs: Record<string, number> = {};
        unifiedFilteredData.forEach((item) => {
            const name = item.materials?.name || item.material_name || 'Desconocido';
            freqs[name] = (freqs[name] || 0) + 1;
        });
        return freqs;
    }, [unifiedFilteredData]);

    return (
        <div className="container mx-auto p-4 md:p-6 pb-20 space-y-6">
            {/* Header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-white/70 backdrop-blur-xl border border-slate-100 shadow-xl shadow-slate-200/40 ring-1 ring-white rounded-3xl p-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-2xl bg-procarni-primary/10 text-procarni-primary">
                            <BarChart3 className="h-5 w-5" />
                        </div>
                        <h1 className="text-2xl font-extrabold text-procarni-dark tracking-tight">Reportes & Análisis</h1>
                    </div>
                    <p className="text-xs md:text-sm text-slate-500 font-medium">
                        Monitoreo inteligente de costos, variaciones de precios y comportamiento de proveedores.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
                    {/* Supplier Select */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 sm:flex-initial">
                        <div className="w-full sm:w-[220px]">
                            <SmartSearch
                                placeholder="Buscar proveedor..."
                                displayValue={selectedSupplierName}
                                selectedId={selectedSupplierId}
                                fetchFunction={searchSuppliersLocal}
                                onSelect={(item) => setSelectedSupplierId(item.id)}
                            />
                        </div>
                        {selectedSupplierId !== 'all' && (
                            <SupplierPriceHistoryDownloadButton
                                supplierId={selectedSupplierId}
                                supplierName={selectedSupplierName}
                                variant="outline"
                                asChild={false}
                                className="shadow-sm rounded-2xl h-10 text-xs"
                            />
                        )}
                    </div>

                    {/* Switch Materia Prima */}
                    <div className="flex items-center space-x-2 bg-slate-50/80 px-3.5 h-10 rounded-2xl border border-slate-200/80 self-stretch sm:self-auto justify-between sm:justify-start">
                        <Label htmlFor="reports-raw-materials-switch" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer select-none">
                            Materia Prima
                        </Label>
                        <Switch
                            id="reports-raw-materials-switch"
                            checked={onlyRawMaterials}
                            onCheckedChange={setOnlyRawMaterials}
                        />
                    </div>

                    {/* Filtro de Fecha Container */}
                    <div className="relative flex flex-col items-stretch sm:items-end w-full sm:w-auto">
                        {/* Filtro de Fecha (Periodo / Día Específico) */}
                        <div className="flex items-center gap-2 bg-slate-50/80 px-2.5 h-10 rounded-2xl border border-slate-200/80 w-full sm:w-auto">
                            <Select
                                value={dateFilterType}
                                onValueChange={(val: 'range' | 'single') => setDateFilterType(val)}
                            >
                                <SelectTrigger className="h-8 w-[125px] border-none bg-transparent shadow-none text-xs focus:ring-0 px-1 font-semibold text-slate-700">
                                    <SelectValue placeholder="Tipo de filtro" />
                                </SelectTrigger>
                                <SelectContent className="rounded-2xl shadow-xl border border-slate-100">
                                    <SelectItem value="range">Periodo</SelectItem>
                                    <SelectItem value="single">Día específico</SelectItem>
                                </SelectContent>
                            </Select>
                            <Separator orientation="vertical" className="h-4 bg-slate-200" />
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        className={cn(
                                            "h-8 justify-start text-left font-normal text-xs bg-transparent w-full sm:w-auto min-w-[155px] hover:bg-white px-2",
                                            dateFilterType === 'single' ? !singleDate && "text-muted-foreground" : !date.from && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-3.5 w-3.5 text-slate-500 shrink-0" />
                                        {dateFilterType === 'single' ? (
                                            singleDate ? format(singleDate, "dd/MM/yyyy") : <span className="truncate">Seleccionar día</span>
                                        ) : (
                                            date.from ? (
                                                date.to ? (
                                                    <span className="truncate font-mono">{format(date.from, "dd/MM/yy")} - {format(date.to, "dd/MM/yy")}</span>
                                                ) : (
                                                    <span className="truncate font-mono">{format(date.from, "dd/MM/yy")}</span>
                                                )
                                            ) : (
                                                <span className="truncate">Seleccionar periodo</span>
                                            )
                                        )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0 rounded-3xl shadow-2xl border border-slate-100" align="end">
                                    {dateFilterType === 'single' ? (
                                        <Calendar
                                            initialFocus
                                            mode="single"
                                            selected={singleDate}
                                            onSelect={(d) => setSingleDate(d)}
                                            locale={es}
                                        />
                                    ) : (
                                        <Calendar
                                            initialFocus
                                            mode="range"
                                            defaultMonth={date.from}
                                            selected={date}
                                            onSelect={(range) => setDate({ from: range?.from, to: range?.to })}
                                            numberOfMonths={isMobile ? 1 : 2}
                                            locale={es}
                                        />
                                    )}
                                </PopoverContent>
                            </Popover>
                        </div>

                        {/* Contenedor sutil para limpiar fechas */}
                        <div className={cn(
                            "absolute top-full right-1 mt-1 flex items-center justify-end transition-all duration-200",
                            hasActiveDateFilter ? "opacity-100" : "opacity-0 pointer-events-none"
                        )}>
                            <button
                                onClick={clearDates}
                                className="text-[10px] text-slate-400 hover:text-procarni-primary hover:underline transition-colors font-semibold whitespace-nowrap"
                            >
                                Limpiar fechas (Ver todos)
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-6">

                {/* --- KPI Cards --- */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard
                        title="Gasto Total"
                        value={kpis.totalSpend}
                        prefix={currency === 'USD' ? '$' : 'Bs'}
                        icon={<DollarSign className="h-4 w-4 text-emerald-600" />}
                        colorClass="text-emerald-700"
                    />
                    <KpiCard
                        title="Orden Promedio"
                        value={kpis.avgOrderValue}
                        prefix={currency === 'USD' ? '$' : 'Bs'}
                        icon={<TrendingUp className="h-4 w-4 text-blue-600" />}
                        colorClass="text-blue-700"
                    />
                    <KpiCard
                        title="Total Órdenes"
                        value={kpis.totalOrders}
                        isCurrency={false}
                        icon={<ShoppingCart className="h-4 w-4 text-violet-600" />}
                        colorClass="text-violet-700"
                    />
                    <Card className="bg-white/90 backdrop-blur-xl border border-slate-100/90 shadow-lg shadow-slate-200/40 ring-1 ring-white rounded-3xl p-5 hover:shadow-xl transition-all duration-200">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-0 pb-2">
                            <CardTitle className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Material Top
                            </CardTitle>
                            <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                                <Package className="h-4 w-4 text-amber-600" />
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 pt-2">
                            <div className="text-base font-bold truncate text-procarni-dark" title={kpis.topMaterial}>
                                {kpis.topMaterial}
                            </div>
                            <p className="text-xs text-slate-500 font-mono font-medium mt-1">
                                {currency === 'USD' ? '$' : 'Bs'}{kpis.topMaterialSpend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* --- Tabs System --- */}
                <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
                    <TabsList className="bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/60 inline-flex flex-wrap gap-1 mb-6">
                        <TabsTrigger value="search" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-md transition-all">
                            Buscador
                        </TabsTrigger>
                        <TabsTrigger value="cashflow" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-md transition-all">
                            Flujo de Caja
                        </TabsTrigger>
                        <TabsTrigger value="price-variation" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-md transition-all">
                            Tendencias
                        </TabsTrigger>
                        <TabsTrigger value="top-suppliers" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-md transition-all">
                            Proveedores
                        </TabsTrigger>
                    </TabsList>

                    {/* Buscador Global (Debajo de la franja de pestañas) */}
                    <div className="relative w-full sm:w-[380px] mx-auto">
                        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <Input
                            type="text"
                            placeholder="Buscar material o proveedor..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50/80 border-slate-200/80 rounded-2xl pl-10 h-10 text-xs focus:bg-white focus:ring-2 focus:ring-procarni-primary/20 transition-all shadow-none"
                        />
                    </div>

                    {/* Tab: Buscador de Compras */}
                    <TabsContent value="search" className="space-y-6 animate-in fade-in-50">
                        <Card className="bg-white/80 backdrop-blur-xl border border-slate-100 shadow-xl shadow-gray-200/50 ring-1 ring-white rounded-3xl p-6 overflow-hidden">
                            <CardHeader className="p-0 pb-4 border-b border-slate-100 mb-4">
                                <CardTitle className="text-lg font-bold text-procarni-dark">Historial Detallado</CardTitle>
                                <CardDescription className="text-xs text-slate-500 font-medium">
                                    Encuentra rápidamente qué se compró, cuándo, a quién y por cuánto.
                                </CardDescription>
                            </CardHeader>
                            <div className="rounded-2xl border border-slate-100 overflow-hidden bg-white shadow-sm max-h-[600px] overflow-y-auto">
                                {isMobile ? (
                                    <div className="divide-y divide-slate-100">
                                        {searchResults.map((item) => (
                                            <div 
                                                key={item.id} 
                                                className="p-4 space-y-3 hover:bg-slate-50/60 transition-colors cursor-pointer"
                                                onClick={() => navigate(`/purchase-orders/${item.purchase_orders.id}`)}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div className="space-y-1 max-w-[70%]">
                                                        <span className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">
                                                            {format(getPurchaseOrderDate(item), 'dd/MM/yyyy')}
                                                        </span>
                                                        <h4 className="font-bold text-procarni-dark text-sm leading-tight">{item.materials?.name || item.material_name}</h4>
                                                        {Array.isArray(item.materials?.search_aliases) && item.materials.search_aliases.length > 0 && (
                                                            <p className="text-[10px] text-slate-400 italic truncate max-w-[200px]" title={`Alias: ${item.materials.search_aliases.join(', ')}`}>
                                                                Alias: {item.materials.search_aliases.join(', ')}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <Badge variant="secondary" className="text-procarni-primary bg-procarni-primary/10 font-mono font-bold text-xs rounded-xl">
                                                        #{item.purchase_orders.sequence_number || 'OC'}
                                                    </Badge>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4 text-xs">
                                                    <div className="space-y-1">
                                                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Proveedor</p>
                                                        <p className="text-slate-700 font-medium truncate">{item.purchase_orders.suppliers.name}</p>
                                                    </div>
                                                    <div className="text-right space-y-1">
                                                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Total</p>
                                                        <p className="font-mono font-bold text-procarni-dark text-xs">
                                                            {item.purchase_orders.currency === 'USD' ? '$' : 'Bs'}{(item.unit_price * item.quantity).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                                                    <span className="text-[10px] text-slate-500 font-medium">
                                                        {item.quantity} {item.units_of_measure?.name || item.unit || 'Und'}
                                                    </span>
                                                    <span className="text-[10px] text-procarni-primary font-bold flex items-center gap-1">
                                                        Ver detalles <ArrowUpRight className="h-3 w-3" />
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                        {searchResults.length === 0 && (
                                            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                                                <div className="bg-slate-100 text-slate-400 p-4 rounded-full mb-4 ring-8 ring-slate-50/50">
                                                    <Search className="h-8 w-8" />
                                                </div>
                                                <h3 className="text-base font-bold text-slate-800">No se encontraron resultados</h3>
                                                <p className="text-xs text-slate-500 max-w-sm mt-1">
                                                    No hay registros de compras que coincidan con los filtros y búsqueda actuales.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader className="bg-slate-50/80 border-b border-slate-100 sticky top-0 z-10 shadow-sm">
                                            <TableRow className="hover:bg-transparent">
                                                <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 pl-4 py-3.5 w-[120px]">Fecha</TableHead>
                                                <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Material</TableHead>
                                                <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Proveedor</TableHead>
                                                <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Cant.</TableHead>
                                                <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Precio Unit.</TableHead>
                                                <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Total</TableHead>
                                                <TableHead className="text-center font-bold text-[10px] tracking-wider uppercase text-slate-500 pr-4 py-3.5 w-[80px]">O.C.</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {searchResults.map((item) => (
                                                <TableRow
                                                    key={item.id}
                                                    className="hover:bg-slate-50/60 transition-colors border-b border-slate-50 group"
                                                >
                                                    <TableCell className="pl-4 py-3.5 text-xs text-slate-600 font-mono">
                                                        {format(getPurchaseOrderDate(item), 'dd/MM/yyyy')}
                                                    </TableCell>
                                                    <TableCell className="py-3.5">
                                                        <div className="flex flex-col">
                                                            <span className="text-procarni-dark font-bold text-sm">{item.materials?.name || item.material_name}</span>
                                                            {Array.isArray(item.materials?.search_aliases) && item.materials.search_aliases.length > 0 && (
                                                                <span className="text-[10px] text-slate-400 italic truncate max-w-[250px]" title={`Alias: ${item.materials.search_aliases.join(', ')}`}>
                                                                    Alias: {item.materials.search_aliases.join(', ')}
                                                                </span>
                                                            )}
                                                            <span className="text-[10px] text-slate-400 font-medium mt-0.5" title="Frecuencia de compra en el periodo">
                                                                Comprado {materialFrequencies[item.materials?.name || item.material_name || 'Desconocido']} veces
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="py-3.5 text-slate-600 text-xs font-medium">{item.purchase_orders.suppliers.name}</TableCell>
                                                    <TableCell className="py-3.5 text-right text-xs">
                                                        <span className="font-mono font-bold">{item.quantity}</span> <span className="text-slate-400">{item.units_of_measure?.name || item.unit || item.materials?.unit || 'Und'}</span>
                                                    </TableCell>
                                                    <TableCell className="py-3.5 text-right font-mono text-xs text-slate-600">
                                                        {item.purchase_orders.currency === 'USD' ? '$' : 'Bs'}{item.unit_price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell className="py-3.5 text-right font-mono font-bold text-xs text-procarni-dark">
                                                        {item.purchase_orders.currency === 'USD' ? '$' : 'Bs'}{(item.unit_price * item.quantity).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell className="pr-4 py-3.5 text-center">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl text-procarni-primary hover:bg-procarni-primary/10" onClick={() => navigate(`/purchase-orders/${item.purchase_orders.id}`)} title={`Ver ${item.purchase_orders.sequence_number || 'Orden'}`}>
                                                            <ArrowUpRight className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {searchResults.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="h-32 text-center text-slate-500 text-xs">
                                                        {filteredData.length === 0
                                                            ? "No hay compras registradas en este periodo con los filtros actuales."
                                                            : "No se encontraron coincidencias para la búsqueda."}
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                )}
                            </div>
                        </Card>
                    </TabsContent>

                    {/* Tab 1: Cash Flow */}
                    <TabsContent value="cashflow" className="space-y-6 animate-in fade-in-50">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Bar Chart Card */}
                            <Card className="border-gray-200 shadow-sm bg-white lg:col-span-2">
                                <CardHeader>
                                    <CardTitle className="text-lg font-semibold text-gray-800">Evolución del Gasto</CardTitle>
                                    <CardDescription>Análisis temporal de compras en {currency}.</CardDescription>
                                </CardHeader>
                                <CardContent className="p-2 sm:p-6">
                                    <div className={cn("w-full mt-4", isMobile ? "h-[280px]" : "h-[350px]")}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={cashFlowData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                                <XAxis
                                                    dataKey="name"
                                                    stroke="#9ca3af"
                                                    fontSize={12}
                                                    tickLine={false}
                                                    axisLine={false}
                                                />
                                                <YAxis
                                                    stroke="#9ca3af"
                                                    fontSize={12}
                                                    tickLine={false}
                                                    axisLine={false}
                                                    tickFormatter={(value) => `${currency === 'USD' ? '$' : ''}${value.toLocaleString('en-US', { notation: 'compact' })}`}
                                                />
                                                <Tooltip
                                                    content={<CustomTooltip currency={currency} />}
                                                    cursor={{ fill: '#f3f4f6' }}
                                                />
                                                <Bar
                                                    dataKey="value"
                                                    fill="#880a0a"
                                                    radius={[4, 4, 0, 0]}
                                                    barSize={40}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Donut Chart Card */}
                            <Card className="border-gray-200 shadow-sm bg-white lg:col-span-1 flex flex-col justify-between">
                                <CardHeader>
                                    <CardTitle className="text-lg font-semibold text-gray-800">Distribución por Categoría</CardTitle>
                                    <CardDescription>Distribución del gasto total en {currency}.</CardDescription>
                                </CardHeader>
                                <CardContent className="p-2 sm:p-6 flex-1 flex flex-col justify-center">
                                    {categorySpendData.length === 0 ? (
                                        <div className="h-[280px] sm:h-[350px] flex items-center justify-center text-gray-400 text-sm italic">
                                            No hay datos disponibles
                                        </div>
                                    ) : (
                                        <>
                                            <div className="h-[200px] w-full flex items-center justify-center">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie
                                                            data={categorySpendData}
                                                            cx="50%"
                                                            cy="50%"
                                                            innerRadius={60}
                                                            outerRadius={80}
                                                            paddingAngle={3}
                                                            dataKey="value"
                                                        >
                                                            {categorySpendData.map((entry, index) => {
                                                                const colors = ['#1B294A', '#880a0a', '#0e5708', '#d97706', '#7c3aed', '#0d9488'];
                                                                return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                                                            })}
                                                        </Pie>
                                                        <Tooltip content={<CustomTooltip currency={currency} />} />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>
                                            <div className="mt-4 space-y-2 max-h-[150px] overflow-y-auto pr-1">
                                                {categorySpendData.map((item, index) => {
                                                    const colors = ['#1B294A', '#880a0a', '#0e5708', '#d97706', '#7c3aed', '#0d9488'];
                                                    const totalSpend = kpis.totalSpend || 1;
                                                    const percent = ((item.value / totalSpend) * 100).toFixed(1);
                                                    return (
                                                        <div key={item.name} className="flex items-center justify-between text-xs">
                                                            <div className="flex items-center gap-2 truncate max-w-[60%]">
                                                                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: colors[index % colors.length] }} />
                                                                <span className="font-medium text-gray-700 truncate capitalize">{item.name.toLowerCase()}</span>
                                                            </div>
                                                            <div className="font-mono text-gray-500 flex-shrink-0 text-right">
                                                                {percent}% <span className="text-[10px] text-gray-400 font-sans">({currency === 'USD' ? '$' : 'Bs'}{item.value.toLocaleString('en-US', { maximumFractionDigits: 0 })})</span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        <Card className="border-gray-200 shadow-sm bg-white overflow-hidden">
                            <CardHeader className="border-b border-gray-100 bg-gray-50/50 py-4">
                                <CardTitle className="text-sm font-medium">Últimas 10 Transacciones (Desglose)</CardTitle>
                            </CardHeader>
                            <div className="rounded-md border-0 sm:border border-gray-100 overflow-hidden bg-white">
                                {isMobile ? (
                                    <div className="divide-y divide-gray-100">
                                        {filteredData.slice(0, 10).map((item) => (
                                            <div 
                                                key={item.id} 
                                                className="p-4 space-y-3 active:bg-gray-50 transition-colors"
                                                onClick={() => navigate(`/purchase-orders/${item.purchase_orders.id}`)}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div className="space-y-1">
                                                        <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                                                            {format(getPurchaseOrderDate(item), 'dd MMM yyyy')}
                                                        </span>
                                                        <h4 className="font-bold text-procarni-dark text-sm leading-tight">{item.purchase_orders.suppliers.name}</h4>
                                                    </div>
                                                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[10px] h-5 py-0 px-2 capitalize">
                                                        {item.purchase_orders.status}
                                                    </Badge>
                                                </div>
                                                <div className="flex justify-between items-end">
                                                    <div className="space-y-1 max-w-[60%]">
                                                        <p className="text-[10px] text-gray-400 uppercase font-semibold">Material</p>
                                                        <p className="text-gray-600 truncate text-xs">{item.materials?.name || item.material_name}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-[10px] text-gray-400 uppercase font-semibold">Monto</p>
                                                        <p className="font-mono font-bold text-procarni-dark text-sm">
                                                            {currency === 'USD' ? '$' : 'Bs'}{(item.unit_price * item.quantity).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        {filteredData.length === 0 && (
                                            <div className="p-8 text-center text-gray-500 text-sm">
                                                No hay datos para este periodo.
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader className="bg-gray-50/50">
                                            <TableRow>
                                                <TableHead className="font-semibold text-xs tracking-wider uppercase text-gray-500 pl-4 py-3 w-[120px]">Fecha</TableHead>
                                                <TableHead className="font-semibold text-xs tracking-wider uppercase text-gray-500 py-3">Proveedor</TableHead>
                                                <TableHead className="font-semibold text-xs tracking-wider uppercase text-gray-500 py-3">Material</TableHead>
                                                <TableHead className="text-right font-semibold text-xs tracking-wider uppercase text-gray-500 py-3">Monto</TableHead>
                                                <TableHead className="text-right font-semibold text-xs tracking-wider uppercase text-gray-500 pr-4 py-3 w-[100px]">Estado</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filteredData.slice(0, 10).map((item) => (
                                                <TableRow
                                                    key={item.id}
                                                    className="hover:bg-gray-50/80 cursor-pointer transition-colors"
                                                    onClick={() => navigate(`/purchase-orders/${item.purchase_orders.id}`)}
                                                >
                                                    <TableCell className="pl-4 py-3 font-medium text-gray-600">
                                                        {format(getPurchaseOrderDate(item), 'dd MMM yyyy')}
                                                    </TableCell>
                                                    <TableCell className="py-3 text-procarni-dark">{item.purchase_orders.suppliers.name}</TableCell>
                                                    <TableCell className="py-3 text-gray-500 text-sm">{item.materials?.name || item.material_name}</TableCell>
                                                    <TableCell className="py-3 text-right font-mono font-medium">
                                                        {currency === 'USD' ? '$' : 'Bs'}{(item.unit_price * item.quantity).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell className="pr-4 py-3 text-right">
                                                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 capitalize">
                                                            {item.purchase_orders.status}
                                                        </Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {filteredData.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                                                        No hay datos para este periodo.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                )}
                            </div>
                        </Card>
                    </TabsContent>

                    {/* Tab 2: Price Variation */}
                    <TabsContent value="price-variation" className="space-y-6 animate-in fade-in-50">
                        <PriceVariationTab
                            materials={materials}
                            currency={currency}
                            dateRange={date}
                            selectedSupplierId={selectedSupplierId}
                            selectedMaterialIds={selectedMaterialsForTrend}
                            setSelectedMaterialIds={setSelectedMaterialsForTrend}
                            filteredData={filteredData}
                            hasActiveSearch={!!debouncedSearchQuery.trim()}
                            globalSearchQuery={searchQuery}
                        />
                    </TabsContent>

                    {/* Tab 3: Top Suppliers */}
                    <TabsContent value="top-suppliers" className="space-y-6 animate-in fade-in-50">
                        {/* Supplier Risk Analysis Card */}
                        <Card className="border-gray-200 shadow-sm bg-white overflow-hidden">
                            <CardHeader className="pb-4">
                                <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                                    <Filter className="h-5 w-5 text-procarni-primary" />
                                    Análisis de Riesgo y Concentración
                                </CardTitle>
                                <CardDescription>
                                    Evaluación de la dependencia de proveedores clave en el periodo seleccionado.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6 pt-0">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {/* Top 3 Concentration */}
                                    <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex flex-col justify-between">
                                        <div>
                                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Concentración Top 3</span>
                                            <div className="text-2xl font-black text-procarni-dark mt-1">
                                                {concentrationMetrics.top3Percent.toFixed(1)}%
                                            </div>
                                            <p className="text-[11px] text-gray-500 mt-1">
                                                Del presupuesto total facturado a los 3 proveedores principales.
                                            </p>
                                        </div>
                                        <div className="mt-4">
                                            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                                                <div 
                                                    className={cn(
                                                        "h-full rounded-full transition-all duration-500",
                                                        concentrationMetrics.top3Percent > 70 ? "bg-red-600" :
                                                        concentrationMetrics.top3Percent >= 40 ? "bg-amber-500" : "bg-emerald-600"
                                                    )}
                                                    style={{ width: `${Math.min(concentrationMetrics.top3Percent, 100)}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* HHI Index */}
                                    <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex flex-col justify-between">
                                        <div>
                                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Índice HHI (Concentración)</span>
                                            <div className="text-2xl font-black text-procarni-dark mt-1 flex items-baseline gap-2">
                                                {concentrationMetrics.hhi.toFixed(0)}
                                                <Badge variant="outline" className={cn("text-[10px] font-bold py-0.5 px-2", concentrationMetrics.badgeColor)}>
                                                    Riesgo {concentrationMetrics.riskLevel}
                                                </Badge>
                                            </div>
                                            <p className="text-[11px] text-gray-500 mt-1">
                                                Medida económica oficial del riesgo de dependencia (0 - 10,000).
                                            </p>
                                        </div>
                                        <div className="mt-3 text-[11px] text-gray-400 italic">
                                            {concentrationMetrics.hhi > 2500 ? 'Alta concentración (>2,500)' :
                                             concentrationMetrics.hhi >= 1500 ? 'Concentración moderada (1,500 - 2,500)' : 'Mercado diversificado (<1,500)'}
                                        </div>
                                    </div>

                                    {/* Recommendation / Feedback */}
                                    <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex flex-col justify-center col-span-1">
                                        <div className="space-y-2">
                                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Recomendación Estratégica</span>
                                            <p className="text-xs text-gray-600 leading-relaxed font-medium">
                                                {concentrationMetrics.riskDesc}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-gray-200 shadow-sm bg-white">
                            <CardHeader>
                                <CardTitle className="text-lg font-semibold text-gray-800">Top Proveedores</CardTitle>
                                <CardDescription>Proveedores con mayor volumen de facturación.</CardDescription>
                            </CardHeader>
                            <CardContent className="p-2 sm:p-6">
                                <div className={cn("w-full mt-4", isMobile ? "h-[350px]" : "h-[400px]")}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart 
                                            layout={isMobile ? "horizontal" : "vertical"} 
                                            data={topSuppliersData.slice(0, isMobile ? 3 : 10)} 
                                            margin={{ top: 20, right: 30, left: isMobile ? 20 : 100, bottom: isMobile ? 40 : 5 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" vertical={isMobile} horizontal={!isMobile} stroke="#e5e7eb" />
                                            {isMobile ? (
                                                <>
                                                    <XAxis
                                                        dataKey="name"
                                                        type="category"
                                                        stroke="#4b5563"
                                                        fontSize={10}
                                                        tickLine={false}
                                                        axisLine={false}
                                                        interval={0}
                                                        angle={-45}
                                                        textAnchor="end"
                                                        height={60}
                                                    />
                                                    <YAxis
                                                        type="number"
                                                        stroke="#9ca3af"
                                                        fontSize={12}
                                                        tickLine={false}
                                                        axisLine={false}
                                                        tickFormatter={(value) => `${currency === 'USD' ? '$' : ''}${value.toLocaleString('en-US', { notation: 'compact' })}`}
                                                    />
                                                </>
                                            ) : (
                                                <>
                                                    <XAxis
                                                        type="number"
                                                        stroke="#9ca3af"
                                                        fontSize={12}
                                                        tickLine={false}
                                                        axisLine={false}
                                                        tickFormatter={(value) => `${currency === 'USD' ? '$' : ''}${value.toLocaleString('en-US', { notation: 'compact' })}`}
                                                    />
                                                    <YAxis
                                                        dataKey="name"
                                                        type="category"
                                                        stroke="#4b5563"
                                                        fontSize={12}
                                                        tickLine={false}
                                                        axisLine={false}
                                                        width={150}
                                                    />
                                                </>
                                            )}
                                            <Tooltip
                                                content={<CustomTooltip currency={currency} />}
                                                cursor={{ fill: '#f3f4f6' }}
                                            />
                                            <Bar
                                                dataKey="value"
                                                fill="#D32F2F"
                                                radius={isMobile ? [4, 4, 0, 0] : [0, 4, 4, 0]}
                                                barSize={isMobile ? 40 : 20}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-gray-200 shadow-sm bg-white overflow-hidden">
                            <CardHeader className="border-b border-gray-100 bg-gray-50/50 py-4">
                                <CardTitle className="text-sm font-medium">Ranking de Proveedores</CardTitle>
                            </CardHeader>
                            <div className="rounded-md border-0 sm:border border-gray-100 overflow-hidden bg-white">
                                {isMobile ? (
                                    <div className="divide-y divide-gray-100">
                                        {topSuppliersData.slice(0, 5).map((item, index: number) => (
                                            <div key={index} className="p-4 space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <div className="flex items-center gap-2">
                                                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-[10px] font-bold text-gray-500">
                                                            {index + 1}
                                                        </span>
                                                        <h4 className="font-bold text-procarni-dark text-sm">{item.name}</h4>
                                                    </div>
                                                    <Badge variant="secondary" className="bg-gray-100 text-gray-700 text-[10px]">
                                                        {((item.value / kpis.totalSpend) * 100).toFixed(1)}% del total
                                                    </Badge>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4 text-sm">
                                                    <div className="space-y-1">
                                                        <p className="text-[10px] text-gray-400 uppercase font-semibold">Total Facturado</p>
                                                        <p className="font-mono font-bold text-procarni-dark text-xs">
                                                            {currency === 'USD' ? '$' : 'Bs'}{item.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                        </p>
                                                    </div>
                                                    <div className="text-right space-y-1">
                                                        <p className="text-[10px] text-gray-400 uppercase font-semibold">Órdenes</p>
                                                        <p className="text-gray-600 text-xs font-medium">{item.orderCount} transacciones</p>
                                                    </div>
                                                </div>
                                                <div className="flex justify-between items-center pt-2 border-t border-gray-50">
                                                    <span className="text-[10px] text-gray-400">
                                                        Última: {item.lastDate ? format(new Date(item.lastDate), 'dd/MM/yy') : '-'}
                                                    </span>
                                                    {item.lastOrderId && (
                                                        <Button
                                                            variant="link"
                                                            className="h-auto p-0 text-[10px] text-procarni-primary hover:text-procarni-primary/80 font-medium"
                                                            onClick={() => navigate(`/purchase-orders/${item.lastOrderId}`)}
                                                        >
                                                            Ver última OC <ArrowUpRight className="h-2.5 w-2.5 ml-0.5" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader className="bg-gray-50/50">
                                            <TableRow>
                                                <TableHead className="font-semibold text-xs tracking-wider uppercase text-gray-500 pl-4 py-3 w-[50px]">#</TableHead>
                                                <TableHead className="font-semibold text-xs tracking-wider uppercase text-gray-500 py-3">Proveedor</TableHead>
                                                <TableHead className="text-right font-semibold text-xs tracking-wider uppercase text-gray-500 py-3">Total Comprado</TableHead>
                                                <TableHead className="text-right font-semibold text-xs tracking-wider uppercase text-gray-500 py-3">Cant. Órdenes</TableHead>
                                                <TableHead className="text-right font-semibold text-xs tracking-wider uppercase text-gray-500 py-3">Última Compra</TableHead>
                                                <TableHead className="text-right font-semibold text-xs tracking-wider uppercase text-gray-500 pr-4 py-3">% del Total</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {topSuppliersData.map((item, index: number) => {
                                                return (
                                                    <TableRow key={index} className="hover:bg-gray-50/50">
                                                        <TableCell className="pl-4 py-3 text-gray-500 font-mono">{index + 1}</TableCell>
                                                        <TableCell className="py-3 font-medium text-procarni-dark">{item.name}</TableCell>
                                                        <TableCell className="py-3 text-right font-mono font-medium">
                                                            {currency === 'USD' ? '$' : 'Bs'}{item.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                        </TableCell>
                                                        <TableCell className="py-3 text-right text-gray-600">{item.orderCount}</TableCell>
                                                        <TableCell className="py-3 text-right text-gray-500 text-sm">
                                                            {item.lastDate ? (
                                                                item.lastOrderId ? (
                                                                    <Button
                                                                        variant="link"
                                                                        className="h-auto p-0 text-gray-500 hover:text-blue-600 font-normal"
                                                                        onClick={() => navigate(`/purchase-orders/${item.lastOrderId}`)}
                                                                    >
                                                                        {format(new Date(item.lastDate), 'dd/MM/yy')}
                                                                        <ArrowUpRight className="h-3 w-3 ml-1" />
                                                                    </Button>
                                                                ) : (
                                                                    format(new Date(item.lastDate), 'dd/MM/yy')
                                                                )
                                                            ) : '-'}
                                                        </TableCell>
                                                        <TableCell className="pr-4 py-3 text-right">
                                                            <Badge variant="secondary" className="bg-gray-100 text-gray-700">
                                                                {((item.value / kpis.totalSpend) * 100).toFixed(1)}%
                                                            </Badge>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                )}
                            </div>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Fixed Floating Currency Toggle Bubble */}
            <div className="fixed bottom-20 right-6 z-50 bg-white/80 backdrop-blur-md shadow-lg border border-gray-200/80 rounded-full p-1 flex items-center gap-0.5 hover:shadow-xl hover:scale-[1.02] transition-all">
                <button
                    onClick={() => setCurrency('USD')}
                    className={cn(
                        "px-3 py-1.5 text-xs font-bold rounded-full transition-all",
                        currency === 'USD' ? "bg-procarni-primary text-white shadow-md" : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
                    )}
                >
                    USD
                </button>
                <button
                    onClick={() => setCurrency('VES')}
                    className={cn(
                        "px-3 py-1.5 text-xs font-bold rounded-full transition-all",
                        currency === 'VES' ? "bg-procarni-primary text-white shadow-md" : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
                    )}
                >
                    VES
                </button>
            </div>
        </div>
    );
};

export default ReportsAnalytics;
