import React from 'react';
import {
  History,
  ChevronRight,
  Save,
  ShoppingCart,
  AlertCircle,
  Calendar,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { fmt, translateStatus } from '@/hooks/useMaterialGeneralProfile';
import type {
  MaterialRecord,
  PriceHistoryItem,
  MaterialPOItem,
} from '@/hooks/useMaterialGeneralProfile';

interface MaterialSidebarAndHistoryProps {
  isNew: boolean;
  material: MaterialRecord | null | undefined;
  materialName: string;
  isHistoryOpen: boolean;
  setIsHistoryOpen: (open: boolean) => void;
  activeHistoryTab: string;
  setActiveHistoryTab: (tab: string) => void;
  filterPeriod: string;
  setFilterPeriod: (period: string) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  filteredPriceHistory: PriceHistoryItem[];
  refetchPriceHistory: () => void;
  isFetchingPriceHistory: boolean;
  handleDownloadPriceHistoryPDF: () => void;
  materialPOs: MaterialPOItem[];
  isLoadingPOs: boolean;
  isSaving: boolean;
  handleSaveChanges: () => void;
  handleGenerarOrdenCompra: () => void;
  onNavigatePO: (poId: string) => void;
}

export const MaterialSidebarAndHistory: React.FC<MaterialSidebarAndHistoryProps> = ({
  isNew,
  material,
  materialName,
  isHistoryOpen,
  setIsHistoryOpen,
  activeHistoryTab,
  setActiveHistoryTab,
  filterPeriod,
  setFilterPeriod,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  filteredPriceHistory,
  refetchPriceHistory,
  isFetchingPriceHistory,
  handleDownloadPriceHistoryPDF,
  materialPOs,
  isLoadingPOs,
  isSaving,
  handleSaveChanges,
  handleGenerarOrdenCompra,
  onNavigatePO,
}) => {
  return (
    <div className="col-span-12 lg:col-span-3">
      <div className="sticky top-24 space-y-6">
        <div className="bg-procarni-dark rounded-[2rem] p-6 shadow-2xl text-white space-y-6">
          <div className="pb-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">
              Acciones de Compra
            </p>

            {!isNew ? (
              <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    onClick={() => {
                      setActiveHistoryTab('precios');
                      setIsHistoryOpen(true);
                    }}
                    className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 px-4 py-6 rounded-xl transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <History className="h-4 w-4 text-slate-300" aria-hidden="true" />
                      <span className="font-bold text-xs text-slate-100">Ver Historial</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300" aria-hidden="true" />
                  </Button>
                </SheetTrigger>

                <div className="grid grid-cols-2 gap-2 px-1 mt-3 pb-2 border-b border-white/10">
                  <Button
                    type="button"
                    onClick={() => {
                      setActiveHistoryTab('precios');
                      setIsHistoryOpen(true);
                    }}
                    className="text-[9px] font-bold h-8 bg-white/5 hover:bg-procarni-primary transition-colors text-slate-200"
                  >
                    PRECIOS
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setActiveHistoryTab('ocs');
                      setIsHistoryOpen(true);
                    }}
                    className="text-[9px] font-bold h-8 bg-white/5 hover:bg-procarni-primary transition-colors text-slate-200"
                  >
                    OCs
                  </Button>
                </div>

                <SheetContent className="w-full sm:max-w-2xl bg-white/95 backdrop-blur-2xl text-slate-900 border-l border-slate-200/80 p-6 overflow-y-auto shadow-2xl animate-in fade-in">
                  <SheetHeader className="pb-4 border-b border-slate-100">
                    <SheetTitle className="text-xl font-black text-procarni-blue tracking-tight">
                      Historial de Compras del Ítem
                    </SheetTitle>
                    <p className="text-xs text-slate-500 font-medium">Nombre: {materialName}</p>
                  </SheetHeader>

                  <Tabs value={activeHistoryTab} onValueChange={setActiveHistoryTab} className="w-full mt-6">
                    <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 rounded-xl">
                      <TabsTrigger
                        value="precios"
                        className="text-xs font-bold py-2 rounded-lg text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue transition-all"
                      >
                        Precios
                      </TabsTrigger>
                      <TabsTrigger
                        value="ocs"
                        className="text-xs font-bold py-2 rounded-lg text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue transition-all"
                      >
                        OCs
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="precios" className="space-y-4 mt-4">
                      <div className="space-y-4 my-2">
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 p-3 rounded-2xl border border-slate-100">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border shadow-sm flex-wrap">
                              {[
                                { id: 'week', label: 'Semana' },
                                { id: 'month', label: 'Mes' },
                                { id: 'day', label: 'Día' },
                                { id: 'custom', label: 'Rango' },
                                { id: 'all', label: 'Todos' },
                              ].map((opt) => (
                                <Button
                                  key={opt.id}
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setFilterPeriod(opt.id);
                                    setStartDate('');
                                    setEndDate('');
                                  }}
                                  className={cn(
                                    'h-8 text-xs px-2.5 rounded-lg transition-all',
                                    filterPeriod === opt.id &&
                                      'bg-procarni-blue text-white hover:bg-procarni-blue hover:text-white font-bold'
                                  )}
                                >
                                  {opt.label}
                                </Button>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              onClick={() => refetchPriceHistory()}
                              disabled={isFetchingPriceHistory}
                              variant="outline"
                              size="icon"
                              aria-label="Actualizar historial de precios"
                              className="h-9 w-9 rounded-xl shrink-0 border-slate-200 text-slate-500 hover:text-procarni-primary"
                              title="Actualizar datos"
                            >
                              <RefreshCw
                                className={cn('h-3.5 w-3.5', isFetchingPriceHistory && 'animate-spin')}
                                aria-hidden="true"
                              />
                            </Button>

                            <Button
                              type="button"
                              onClick={handleDownloadPriceHistoryPDF}
                              disabled={filteredPriceHistory.length === 0}
                              className="h-9 text-xs font-bold bg-procarni-secondary hover:bg-green-700 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5"
                            >
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              Descargar PDF ({filteredPriceHistory.length})
                            </Button>
                          </div>
                        </div>

                        {filterPeriod === 'day' && (
                          <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="grid grid-cols-1 bg-slate-50/50 p-3 rounded-2xl border border-slate-100/50">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Seleccionar Día
                                </label>
                                <div className="relative">
                                  <Calendar
                                    className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                                    aria-hidden="true"
                                  />
                                  <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-procarni-primary/20"
                                  />
                                </div>
                              </div>
                            </div>
                            {startDate && (
                              <div className="flex justify-end">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => setStartDate('')}
                                  className="h-7 text-[10px] text-slate-400 hover:text-procarni-primary hover:bg-slate-100 rounded-lg px-2"
                                >
                                  Limpiar fecha (Ver todos)
                                </Button>
                              </div>
                            )}
                          </div>
                        )}

                        {filterPeriod === 'custom' && (
                          <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3 rounded-2xl border border-slate-100/50">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Desde
                                </label>
                                <div className="relative">
                                  <Calendar
                                    className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                                    aria-hidden="true"
                                  />
                                  <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-procarni-primary/20"
                                  />
                                </div>
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Hasta
                                </label>
                                <div className="relative">
                                  <Calendar
                                    className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                                    aria-hidden="true"
                                  />
                                  <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-procarni-primary/20"
                                  />
                                </div>
                              </div>
                            </div>
                            {(startDate || endDate) && (
                              <div className="flex justify-end">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => {
                                    setStartDate('');
                                    setEndDate('');
                                  }}
                                  className="h-7 text-[10px] text-slate-400 hover:text-procarni-primary hover:bg-slate-100 rounded-lg px-2"
                                >
                                  Limpiar fechas (Ver todos)
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {filteredPriceHistory.length === 0 ? (
                        <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-3xl flex flex-col items-center justify-center gap-2 text-slate-400">
                          <FileText className="h-8 w-8 text-slate-300 animate-pulse" aria-hidden="true" />
                          <p className="text-xs font-bold text-slate-600">No se encontraron registros</p>
                          <p className="text-[10px] max-w-xs px-4">
                            No hay precios registrados en el periodo seleccionado.
                          </p>
                        </div>
                      ) : (
                        <div
                          tabIndex={0}
                          role="region"
                          aria-label="Tabla de historial de precios"
                          className="border border-slate-100 rounded-2xl overflow-x-auto bg-white shadow-sm max-h-[50vh] overflow-y-auto focus:outline-none focus:ring-2 focus:ring-procarni-blue/30"
                        >
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-100">
                                <th className="text-[10px] uppercase font-bold text-slate-500 py-3 px-4">
                                  Fecha
                                </th>
                                <th className="text-[10px] uppercase font-bold text-slate-500 py-3 px-2">
                                  Proveedor
                                </th>
                                <th className="text-[10px] uppercase font-bold text-slate-500 py-3 px-2">
                                  Referencia
                                </th>
                                <th className="text-[10px] uppercase font-bold text-slate-500 py-3 px-4 text-right">
                                  Precio
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {filteredPriceHistory.map((ph, idx) => {
                                const po = ph.purchase_orders;
                                const year = po?.issue_date
                                  ? new Date(po.issue_date).getFullYear()
                                  : new Date(ph.recorded_at).getFullYear();
                                const month = po?.issue_date
                                  ? String(new Date(po.issue_date).getMonth() + 1).padStart(2, '0')
                                  : String(new Date(ph.recorded_at).getMonth() + 1).padStart(2, '0');
                                const displayId = po
                                  ? `OC-${year}-${month}-${String(po.sequence_number || 0).padStart(3, '0')}`
                                  : ph.reference_doc || 'Manual';
                                const cur = ph.currency || 'USD';
                                const sym = cur === 'VES' ? 'Bs. ' : cur === 'EUR' ? '€' : '$';

                                return (
                                  <tr
                                    key={`history-${ph.id || ph.recorded_at}-${idx}`}
                                    className="hover:bg-slate-50/30 transition-colors"
                                  >
                                    <td className="py-3 px-4 text-slate-500 font-mono">
                                      {new Date(ph.recorded_at).toLocaleDateString()}
                                    </td>
                                    <td
                                      className="py-3 px-2 font-bold text-slate-800 truncate max-w-[150px]"
                                      title={ph.suppliers?.name || undefined}
                                    >
                                      {ph.suppliers?.name || 'Desconocido'}
                                    </td>
                                    <td className="py-3 px-2">
                                      {po ? (
                                        <span
                                          onClick={() => onNavigatePO(po.id)}
                                          className="text-procarni-blue hover:underline cursor-pointer font-bold"
                                        >
                                          {displayId}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400 font-medium">{displayId}</span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                                      <span className="font-extrabold text-procarni-secondary">
                                        {sym}
                                        {fmt(ph.unit_price, 4)}
                                      </span>
                                      <span className="text-[10px] text-gray-500 font-bold ml-1">{cur}</span>
                                      <span className="text-[9px] text-slate-400 ml-1">
                                        / {ph.unit || material?.unit || 'KG'}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="ocs" className="space-y-4 mt-4">
                      {isLoadingPOs ? (
                        <div className="space-y-2">
                          <Skeleton className="h-12 rounded-xl bg-slate-100" />
                          <Skeleton className="h-12 rounded-xl bg-slate-100" />
                        </div>
                      ) : materialPOs.length === 0 ? (
                        <p className="text-xs text-gray-500 italic py-4 text-center">
                          Sin órdenes de compra registradas para este ítem.
                        </p>
                      ) : (
                        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
                          {materialPOs.map((item, idx) => {
                            const po = item.purchase_orders;
                            if (!po) return null;
                            const year = po.issue_date
                              ? new Date(po.issue_date).getFullYear()
                              : new Date().getFullYear();
                            const month = po.issue_date
                              ? String(new Date(po.issue_date).getMonth() + 1).padStart(2, '0')
                              : '01';
                            const displayId = `OC-${year}-${month}-${String(po.sequence_number || 0).padStart(3, '0')}`;

                            return (
                              <div
                                key={`po-item-${item.id}-${idx}`}
                                onClick={() => onNavigatePO(po.id)}
                                className="p-4 border border-slate-200/80 rounded-2xl bg-white flex justify-between items-center text-xs cursor-pointer shadow-sm hover:border-slate-300 hover:shadow-md transition-all"
                              >
                                <div className="space-y-1.5 min-w-0 flex-1 pr-3">
                                  <div className="flex items-center gap-2">
                                    <span className="font-extrabold text-procarni-blue text-sm">
                                      {displayId}
                                    </span>
                                    <Badge
                                      variant="outline"
                                      className="text-[9px] font-extrabold uppercase tracking-wider py-0.5 px-2 border-slate-300 bg-slate-50 text-slate-700 rounded-md"
                                    >
                                      {translateStatus(po.status)}
                                    </Badge>
                                  </div>
                                  <p className="text-slate-800 font-bold truncate">
                                    {po.suppliers?.name || 'Desconocido'}
                                  </p>
                                  <p className="text-[10px] text-slate-500 font-mono font-semibold">
                                    F. Emisión:{' '}
                                    {po.issue_date ? new Date(po.issue_date).toLocaleDateString() : '—'}
                                  </p>
                                </div>
                                <div className="text-right font-mono tabular-nums space-y-0.5">
                                  <p className="font-bold text-slate-800 text-sm">
                                    {fmt(item.quantity, 2)} {material?.unit || 'KG'}
                                  </p>
                                  <p className="text-[10px] text-slate-500 font-bold">
                                    ${fmt(item.unit_price, 4)} / {material?.unit || 'KG'}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </SheetContent>
              </Sheet>
            ) : (
              <div className="p-4 text-center bg-white/5 rounded-xl border border-dashed border-white/10 text-xs text-slate-300 italic">
                Guarda el material para ver su historial
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col gap-3">
            <Button
              type="button"
              disabled={isSaving}
              onClick={handleSaveChanges}
              className="w-full bg-procarni-primary hover:bg-procarni-primary/95 text-white py-6 rounded-2xl font-bold shadow-lg shadow-procarni-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {isSaving ? (isNew ? 'Creando...' : 'Guardando...') : isNew ? 'Crear Material' : 'Guardar Cambios'}
            </Button>

            {!isNew && (
              <Button
                type="button"
                onClick={handleGenerarOrdenCompra}
                className="w-full bg-white text-procarni-dark hover:bg-slate-50 py-6 rounded-2xl font-bold hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs border border-slate-200"
              >
                <ShoppingCart className="h-4 w-4 text-procarni-primary" aria-hidden="true" />
                Generar Orden Compra
              </Button>
            )}
          </div>
        </div>

        {/* Audit Card */}
        {!isNew && material && (
          <div className="p-6 bg-white/70 backdrop-blur-xl ring-1 ring-white/60 rounded-[2rem] border border-dashed border-slate-200/80 shadow-md">
            <div className="flex items-center gap-2 text-gray-400 mb-2">
              <AlertCircle className="h-4 w-4 text-gray-400" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Auditoría</span>
            </div>
            <p className="text-[11px] text-gray-500 font-medium italic leading-relaxed">
              Creado: {new Date(material.created_at).toLocaleDateString()}
              <br />
              Última actualización:{' '}
              {material.updated_at ? new Date(material.updated_at).toLocaleDateString() : '—'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
