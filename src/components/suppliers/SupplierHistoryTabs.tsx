import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, ExternalLink, TrendingUp, TrendingDown, ShoppingCart, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { calculateTotals } from '@/utils/calculations';
import { translateStatus, getStatusColorClass } from '@/utils/statusTranslations';
import { PriceAnalysisItem, SuggestedMaterialItem, SupplierDetailsData } from '@/hooks/useSupplierDetails';

interface OrderItem {
  material_id?: string | null;
  material_name?: string;
  description?: string;
  quantity?: number;
  unit_price?: number;
  is_exempt?: boolean;
}

interface PurchaseOrderRow {
  id: string;
  sequence_number?: number | null;
  issue_date?: string | null;
  status: string;
  purchase_order_items?: OrderItem[];
}

interface ServiceOrderRow {
  id: string;
  sequence_number?: number | null;
  issue_date?: string | null;
  status: string;
  service_order_items?: OrderItem[];
  service_order_materials?: OrderItem[];
}

interface SupplierHistoryTabsProps {
  supplier: SupplierDetailsData | null | undefined;
  purchaseOrders: PurchaseOrderRow[];
  serviceOrders: ServiceOrderRow[];
  filteredPurchaseOrders: PurchaseOrderRow[];
  filteredServiceOrders: ServiceOrderRow[];
  priceAnalysisByMaterial: PriceAnalysisItem[];
  filteredPriceAnalysis: PriceAnalysisItem[];
  suggestedMaterials: SuggestedMaterialItem[];
  filteredSuggestedMaterials: SuggestedMaterialItem[];
  searchPO: string;
  setSearchPO: (val: string) => void;
  searchSO: string;
  setSearchSO: (val: string) => void;
  searchPriceHistory: string;
  setSearchPriceHistory: (val: string) => void;
  searchSuggested: string;
  setSearchSuggested: (val: string) => void;
  selectedSuggestIds: Set<string>;
  setSelectedSuggestIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  toggleSuggestSelection: (key: string) => void;
  onGenerateOCFromSuggestions: () => void;
}

export const SupplierHistoryTabs: React.FC<SupplierHistoryTabsProps> = ({
  supplier,
  purchaseOrders,
  serviceOrders,
  filteredPurchaseOrders,
  filteredServiceOrders,
  priceAnalysisByMaterial,
  filteredPriceAnalysis,
  suggestedMaterials,
  filteredSuggestedMaterials,
  searchPO,
  setSearchPO,
  searchSO,
  setSearchSO,
  searchPriceHistory,
  setSearchPriceHistory,
  searchSuggested,
  setSearchSuggested,
  selectedSuggestIds,
  setSelectedSuggestIds,
  toggleSuggestSelection,
  onGenerateOCFromSuggestions,
}) => {
  const navigate = useNavigate();
  const tableHeaderClass = 'text-[10px] uppercase tracking-wider font-bold text-slate-400 py-3';

  return (
    <div className="grid grid-cols-12 gap-8 items-start">
      <div className="col-span-12 lg:col-span-9">
        <section className="bg-white/70 backdrop-blur-xl ring-1 ring-white/60 p-8 rounded-[2rem] shadow-xl shadow-gray-200/50 space-y-6">
          <Tabs defaultValue="ordenes-compra" className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 bg-slate-100/80 p-1.5 rounded-2xl gap-1">
              <TabsTrigger
                value="ordenes-compra"
                className="text-xs font-bold py-2.5 rounded-xl text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all"
              >
                Órdenes Compra (
                {filteredPurchaseOrders.length !== purchaseOrders.length
                  ? `${filteredPurchaseOrders.length}/${purchaseOrders.length}`
                  : purchaseOrders.length}
                )
              </TabsTrigger>
              <TabsTrigger
                value="ordenes-servicio"
                className="text-xs font-bold py-2.5 rounded-xl text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all"
              >
                Servicios (
                {filteredServiceOrders.length !== serviceOrders.length
                  ? `${filteredServiceOrders.length}/${serviceOrders.length}`
                  : serviceOrders.length}
                )
              </TabsTrigger>
              <TabsTrigger
                value="historial-precios"
                className="text-xs font-bold py-2.5 rounded-xl text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all"
              >
                Historial Precios (
                {filteredPriceAnalysis.length !== priceAnalysisByMaterial.length
                  ? `${filteredPriceAnalysis.length}/${priceAnalysisByMaterial.length}`
                  : priceAnalysisByMaterial.length}
                )
              </TabsTrigger>
              <TabsTrigger
                value="sugeridos"
                className="text-xs font-bold py-2.5 rounded-xl text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all"
              >
                Más Comprados (
                {filteredSuggestedMaterials.length !== suggestedMaterials.length
                  ? `${filteredSuggestedMaterials.length}/${suggestedMaterials.length}`
                  : suggestedMaterials.length}
                )
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: ÓRDENES DE COMPRA */}
            <TabsContent value="ordenes-compra" className="pt-4 space-y-3">
              {purchaseOrders.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
                  <div className="text-xs text-slate-500 font-medium">
                    Mostrando {filteredPurchaseOrders.length} de {purchaseOrders.length}{' '}
                    {purchaseOrders.length === 1 ? 'orden' : 'órdenes'}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                    <Input
                      aria-label="Buscar orden de compra"
                      placeholder="Buscar por Nº, fecha, material o estado..."
                      value={searchPO}
                      onChange={(e) => setSearchPO(e.target.value)}
                      className="pl-8 bg-slate-50 border-slate-200 rounded-xl h-9 text-xs focus:ring-procarni-primary/20 w-full"
                    />
                  </div>
                </div>
              )}

              {purchaseOrders.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No hay órdenes de compra registradas para este proveedor.
                </div>
              ) : filteredPurchaseOrders.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No se encontraron órdenes de compra que coincidan con &quot;{searchPO}&quot;.
                </div>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Órdenes de compra del proveedor"
                  className="overflow-x-auto rounded-2xl border border-slate-100 bg-white/60"
                >
                  <Table>
                    <TableHeader className="bg-slate-50/70">
                      <TableRow className="border-b border-slate-100">
                        <TableHead className={cn(tableHeaderClass, 'pl-4')}>Nº Orden</TableHead>
                        <TableHead className={tableHeaderClass}>Fecha</TableHead>
                        <TableHead className={tableHeaderClass}>Total ($)</TableHead>
                        <TableHead className={tableHeaderClass}>Estado</TableHead>
                        <TableHead className={cn(tableHeaderClass, 'text-right pr-4')}>Acción</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPurchaseOrders.map((po) => {
                        const orderTotal = calculateTotals(po.purchase_order_items || []).total;
                        return (
                          <TableRow
                            key={po.id}
                            className="hover:bg-slate-50/50 border-b border-slate-50 last:border-none transition-colors"
                          >
                            <TableCell className="font-mono text-xs font-bold text-slate-700 pl-4 py-3">
                              {po.sequence_number ? `OC-${po.sequence_number}` : po.id ? String(po.id).substring(0, 8) : '—'}
                            </TableCell>
                            <TableCell className="text-xs text-slate-500 py-3">
                              {po.issue_date ? new Date(po.issue_date).toLocaleDateString() : '—'}
                            </TableCell>
                            <TableCell className="font-mono text-xs font-bold text-procarni-dark py-3">
                              ${orderTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="py-3">
                              <Badge variant="outline" className={cn('text-[10px] font-bold border', getStatusColorClass(po.status))}>
                                {translateStatus(po.status)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right pr-4 py-3">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => navigate(`/purchase-orders/${po.id}`)}
                                className="h-7 text-xs font-bold text-procarni-blue hover:bg-blue-50 rounded-lg"
                              >
                                Ver <ExternalLink className="h-3 w-3 ml-1" aria-hidden="true" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            {/* TAB 2: ÓRDENES DE SERVICIO */}
            <TabsContent value="ordenes-servicio" className="pt-4 space-y-3">
              {serviceOrders.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
                  <div className="text-xs text-slate-500 font-medium">
                    Mostrando {filteredServiceOrders.length} de {serviceOrders.length}{' '}
                    {serviceOrders.length === 1 ? 'servicio' : 'servicios'}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                    <Input
                      aria-label="Buscar orden de servicio"
                      placeholder="Buscar por Nº, fecha, servicio o estado..."
                      value={searchSO}
                      onChange={(e) => setSearchSO(e.target.value)}
                      className="pl-8 bg-slate-50 border-slate-200 rounded-xl h-9 text-xs focus:ring-procarni-primary/20 w-full"
                    />
                  </div>
                </div>
              )}

              {serviceOrders.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No hay órdenes de servicio registradas para este proveedor.
                </div>
              ) : filteredServiceOrders.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No se encontraron órdenes de servicio que coincidan con &quot;{searchSO}&quot;.
                </div>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Órdenes de servicio del proveedor"
                  className="overflow-x-auto rounded-2xl border border-slate-100 bg-white/60"
                >
                  <Table>
                    <TableHeader className="bg-slate-50/70">
                      <TableRow className="border-b border-slate-100">
                        <TableHead className={cn(tableHeaderClass, 'pl-4')}>Nº Servicio</TableHead>
                        <TableHead className={tableHeaderClass}>Fecha</TableHead>
                        <TableHead className={tableHeaderClass}>Monto ($)</TableHead>
                        <TableHead className={tableHeaderClass}>Estado</TableHead>
                        <TableHead className={cn(tableHeaderClass, 'text-right pr-4')}>Acción</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredServiceOrders.map((so) => {
                        const serviceTotal = calculateTotals([
                          ...(so.service_order_items || []),
                          ...(so.service_order_materials || []),
                        ]).total;
                        return (
                          <TableRow
                            key={so.id}
                            className="hover:bg-slate-50/50 border-b border-slate-50 last:border-none transition-colors"
                          >
                            <TableCell className="font-mono text-xs font-bold text-slate-700 pl-4 py-3">
                              {so.sequence_number ? `OS-${so.sequence_number}` : so.id ? String(so.id).substring(0, 8) : '—'}
                            </TableCell>
                            <TableCell className="text-xs text-slate-500 py-3">
                              {so.issue_date ? new Date(so.issue_date).toLocaleDateString() : '—'}
                            </TableCell>
                            <TableCell className="font-mono text-xs font-bold text-procarni-dark py-3">
                              ${serviceTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="py-3">
                              <Badge variant="outline" className={cn('text-[10px] font-bold border', getStatusColorClass(so.status))}>
                                {translateStatus(so.status)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right pr-4 py-3">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => navigate(`/service-orders/${so.id}`)}
                                className="h-7 text-xs font-bold text-procarni-blue hover:bg-blue-50 rounded-lg"
                              >
                                Ver <ExternalLink className="h-3 w-3 ml-1" aria-hidden="true" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            {/* TAB 3: HISTORIAL DE PRECIOS */}
            <TabsContent value="historial-precios" className="pt-4 space-y-3">
              {priceAnalysisByMaterial.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
                  <div className="text-xs text-slate-500 font-medium">
                    Mostrando {filteredPriceAnalysis.length} de {priceAnalysisByMaterial.length}{' '}
                    {priceAnalysisByMaterial.length === 1 ? 'material' : 'materiales'}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                    <Input
                      aria-label="Buscar historial de precios"
                      placeholder="Buscar material, código o unidad..."
                      value={searchPriceHistory}
                      onChange={(e) => setSearchPriceHistory(e.target.value)}
                      className="pl-8 bg-slate-50 border-slate-200 rounded-xl h-9 text-xs focus:ring-procarni-primary/20 w-full"
                    />
                  </div>
                </div>
              )}

              {priceAnalysisByMaterial.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No hay registros de precios históricos para este proveedor.
                </div>
              ) : filteredPriceAnalysis.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No se encontraron materiales que coincidan con &quot;{searchPriceHistory}&quot;.
                </div>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Historial de precios del proveedor"
                  className="overflow-x-auto rounded-2xl border border-slate-100 bg-white/60"
                >
                  <Table>
                    <TableHeader className="bg-slate-50/70">
                      <TableRow className="border-b border-slate-100">
                        <TableHead className={cn(tableHeaderClass, 'pl-4')}>Material</TableHead>
                        <TableHead className={tableHeaderClass}>Unidad</TableHead>
                        <TableHead className={tableHeaderClass}>Precio Mínimo</TableHead>
                        <TableHead className={tableHeaderClass}>Precio Promedio</TableHead>
                        <TableHead className={tableHeaderClass}>Precio Máximo</TableHead>
                        <TableHead className={tableHeaderClass}>Último Precio</TableHead>
                        <TableHead className={cn(tableHeaderClass, 'text-center pr-4')}>Tendencia</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPriceAnalysis.map((m) => (
                        <TableRow
                          key={m.materialId}
                          className="hover:bg-slate-50/50 border-b border-slate-50 last:border-none transition-colors"
                        >
                          <TableCell className="font-bold text-xs text-slate-800 pl-4 py-3">{m.name}</TableCell>
                          <TableCell className="font-mono text-xs text-slate-500 py-3">{m.unit}</TableCell>
                          <TableCell className="font-mono text-xs text-slate-600 py-3">${m.min.toFixed(4)}</TableCell>
                          <TableCell className="font-mono text-xs font-semibold text-slate-700 py-3">
                            ${m.avg.toFixed(4)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-slate-600 py-3">${m.max.toFixed(4)}</TableCell>
                          <TableCell className="font-mono text-xs font-black text-procarni-primary py-3">
                            ${m.latestPrice.toFixed(4)}
                          </TableCell>
                          <TableCell className="text-center pr-4 py-3">
                            {m.trend === 'up' && (
                              <Badge className="bg-red-50 text-procarni-primary border-red-200 text-[10px] font-bold">
                                <TrendingUp className="h-3 w-3 mr-1" aria-hidden="true" /> Alza
                              </Badge>
                            )}
                            {m.trend === 'down' && (
                              <Badge className="bg-emerald-50 text-procarni-secondary border-emerald-200 text-[10px] font-bold">
                                <TrendingDown className="h-3 w-3 mr-1" aria-hidden="true" /> Baja
                              </Badge>
                            )}
                            {m.trend === 'stable' && (
                              <Badge variant="outline" className="text-[10px] font-bold text-slate-500">
                                Estable
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            {/* TAB 4: MÁS COMPRADOS / SUGERIDOS */}
            <TabsContent value="sugeridos" className="pt-4 space-y-4">
              {suggestedMaterials.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No hay historial de compras suficiente para generar sugerencias.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-wrap">
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                      <Input
                        aria-label="Buscar en materiales más comprados"
                        placeholder="Buscar en más comprados..."
                        value={searchSuggested}
                        onChange={(e) => setSearchSuggested(e.target.value)}
                        className="pl-8 bg-slate-50 border-slate-200 rounded-xl h-9 text-xs focus:ring-procarni-primary/20 w-full"
                      />
                    </div>

                    <Button
                      onClick={onGenerateOCFromSuggestions}
                      disabled={selectedSuggestIds.size === 0}
                      className="bg-procarni-primary hover:bg-procarni-primary/95 text-white font-bold text-xs rounded-xl h-9 px-4 shadow-md flex items-center gap-1.5 transition-all disabled:opacity-40"
                    >
                      <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                      <span>Generar OC ({selectedSuggestIds.size})</span>
                    </Button>
                  </div>

                  {filteredSuggestedMaterials.length === 0 ? (
                    <div className="text-center py-10 text-gray-400 text-xs italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                      No se encontraron materiales recurrentes que coincidan con &quot;{searchSuggested}&quot;.
                    </div>
                  ) : (
                    <div
                      tabIndex={0}
                      role="region"
                      aria-label="Materiales más comprados"
                      className="overflow-x-auto rounded-2xl border border-slate-100 bg-white/60"
                    >
                      <Table>
                        <TableHeader className="bg-slate-50/70">
                          <TableRow className="border-b border-slate-100">
                            <TableHead className="w-12 pl-4">
                              <Checkbox
                                aria-label="Seleccionar todos los materiales sugeridos"
                                checked={
                                  filteredSuggestedMaterials.length > 0 &&
                                  filteredSuggestedMaterials.every((m) => {
                                    const key = (m.material_id || m.material_name) as string;
                                    return selectedSuggestIds.has(key);
                                  })
                                }
                                onCheckedChange={(checked) => {
                                  const next = new Set(selectedSuggestIds);
                                  filteredSuggestedMaterials.forEach((m) => {
                                    const key = (m.material_id || m.material_name) as string;
                                    if (!key) return;
                                    if (checked) next.add(key);
                                    else next.delete(key);
                                  });
                                  setSelectedSuggestIds(next);
                                }}
                              />
                            </TableHead>
                            <TableHead className={tableHeaderClass}>Material</TableHead>
                            <TableHead className={tableHeaderClass}>Unidad</TableHead>
                            <TableHead className={tableHeaderClass}>Veces Comprado</TableHead>
                            <TableHead className={tableHeaderClass}>Último Precio ($)</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredSuggestedMaterials.map((item) => {
                            const key = (item.material_id || item.material_name) as string;
                            const isChecked = selectedSuggestIds.has(key);
                            return (
                              <TableRow
                                key={`suggest-${key}`}
                                className={cn(
                                  'hover:bg-slate-50/50 border-b border-slate-50 last:border-none transition-colors cursor-pointer',
                                  isChecked && 'bg-blue-50/20'
                                )}
                                onClick={() => toggleSuggestSelection(key)}
                              >
                                <TableCell className="pl-4 py-3" onClick={(e) => e.stopPropagation()}>
                                  <Checkbox
                                    aria-label={`Seleccionar ${item.material_name}`}
                                    checked={isChecked}
                                    onCheckedChange={() => toggleSuggestSelection(key)}
                                  />
                                </TableCell>
                                <TableCell className="font-bold text-xs text-slate-800 py-3">{item.material_name}</TableCell>
                                <TableCell className="font-mono text-xs text-slate-500 py-3">{item.unit || 'UND'}</TableCell>
                                <TableCell className="py-3">
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] font-bold bg-blue-50 text-procarni-blue border-blue-200"
                                  >
                                    {item.count} {item.count === 1 ? 'orden' : 'órdenes'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="font-mono text-xs font-bold text-procarni-dark py-3">
                                  ${(item.unit_price || 0).toFixed(4)}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </section>
      </div>

      {/* Columna Derecha: Auditoría */}
      <div className="col-span-12 lg:col-span-3">
        {supplier && (
          <div className="p-6 bg-white/70 backdrop-blur-xl ring-1 ring-white/60 rounded-[2rem] border border-dashed border-slate-200/80 shadow-sm space-y-1">
            <div className="flex items-center gap-2 text-gray-400 mb-2">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Auditoría</span>
            </div>
            <p className="text-[11px] text-gray-500 font-medium italic leading-relaxed">
              Registrado: {supplier.created_at ? new Date(supplier.created_at).toLocaleDateString() : '—'}
              <br />
              Última actualización: {supplier.updated_at ? new Date(supplier.updated_at).toLocaleDateString() : '—'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
