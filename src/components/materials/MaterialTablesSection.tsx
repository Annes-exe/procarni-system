import React from 'react';
import { Truck, DollarSign, ChevronRight, Info, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { fmt } from '@/hooks/useMaterialGeneralProfile';
import type { MaterialSupplierItem, PriceHistoryItem } from '@/hooks/useMaterialGeneralProfile';

interface MaterialTablesSectionProps {
  suppliers: MaterialSupplierItem[];
  isLoadingSuppliers: boolean;
  priceHistory: PriceHistoryItem[];
  onOpenAddSupplier: () => void;
  onNavigateSupplier: (supplierId: string) => void;
}

export const MaterialTablesSection: React.FC<MaterialTablesSectionProps> = ({
  suppliers,
  isLoadingSuppliers,
  priceHistory,
  onOpenAddSupplier,
  onNavigateSupplier,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* Proveedores */}
      <section className="bg-white/70 backdrop-blur-xl ring-1 ring-white/60 p-6 rounded-[2rem] shadow-xl shadow-gray-200/50">
        <div className="flex justify-between items-center mb-6 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-procarni-primary" aria-hidden="true" />
            <h4 className="font-extrabold text-sm text-procarni-dark tracking-tight">
              Proveedores Habilitados
            </h4>
          </div>
          <Button
            type="button"
            onClick={onOpenAddSupplier}
            aria-label="Asociar proveedores al material"
            className="w-9 h-9 rounded-full bg-procarni-primary hover:bg-procarni-primary/95 text-white flex items-center justify-center p-0 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
          {isLoadingSuppliers ? (
            <div className="space-y-2">
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
            </div>
          ) : suppliers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-100">
              <Info className="h-5 w-5 text-gray-400 mb-1" aria-hidden="true" />
              <p className="text-xs text-gray-400 font-medium">Ningún proveedor habilitado.</p>
            </div>
          ) : (
            suppliers.map((s, idx) => (
              <div
                key={`${s.id}-${idx}`}
                onClick={() => onNavigateSupplier(s.id)}
                className="flex items-center justify-between p-4 bg-white border border-slate-200/80 rounded-2xl hover:border-slate-300 hover:shadow-sm cursor-pointer transition-all"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold text-xs text-slate-800 truncate">{s.name}</p>
                  <p className="text-[10px] text-gray-400 truncate">
                    {s.city || 'Ubicación no registrada'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" aria-hidden="true" />
              </div>
            ))
          )}
        </div>
      </section>

      {/* Últimos precios de compra */}
      <section className="bg-white/70 backdrop-blur-xl ring-1 ring-white/60 p-6 rounded-[2rem] shadow-xl shadow-gray-200/50">
        <div className="flex items-center gap-2 mb-6 pb-2 border-b border-slate-100">
          <DollarSign className="h-5 w-5 text-procarni-primary" aria-hidden="true" />
          <h4 className="font-extrabold text-sm text-procarni-dark tracking-tight">
            Últimos Precios de Compra
          </h4>
        </div>

        <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
          {priceHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-100">
              <Info className="h-5 w-5 text-gray-400 mb-1" aria-hidden="true" />
              <p className="text-xs text-gray-400 font-medium">Sin compras registradas aún.</p>
            </div>
          ) : (
            priceHistory.slice(0, 5).map((ph, idx) => {
              const cur = ph.currency || 'USD';
              const sym = cur === 'VES' ? 'Bs. ' : cur === 'EUR' ? '€' : '$';
              return (
                <div
                  key={`price-${ph.id || ph.recorded_at}-${idx}`}
                  className="flex justify-between items-center p-4 bg-white border border-slate-200/80 rounded-2xl text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-bold text-slate-800 truncate max-w-[150px]">
                      {ph.suppliers?.name || 'Desconocido'}
                    </p>
                    <p className="text-[9px] text-gray-400">
                      Ref:{' '}
                      {ph.purchase_orders?.issue_date
                        ? `OC-${new Date(ph.purchase_orders.issue_date).getFullYear()}-${String(ph.purchase_orders.sequence_number || 0).padStart(3, '0')}`
                        : 'Manual'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold font-mono tabular-nums text-procarni-secondary">
                      {sym}
                      {fmt(ph.unit_price, 4)}{' '}
                      <span className="text-[10px] text-gray-500 font-bold ml-0.5">{cur}</span>
                    </p>
                    <p className="text-[9px] text-gray-400">
                      {new Date(ph.recorded_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
