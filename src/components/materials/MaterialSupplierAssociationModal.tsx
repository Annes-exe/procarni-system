import React from 'react';
import { Search } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { MaterialSupplierItem, BasicSupplierOption } from '@/hooks/useMaterialGeneralProfile';

interface MaterialSupplierAssociationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suppliers: MaterialSupplierItem[];
  filteredSuppliers: BasicSupplierOption[];
  selectedSupplierIds: string[];
  setSelectedSupplierIds: React.Dispatch<React.SetStateAction<string[]>>;
  supplierSearchQuery: string;
  setSupplierSearchQuery: (query: string) => void;
  isAssociating: boolean;
  onSave: () => void;
}

export const MaterialSupplierAssociationModal: React.FC<MaterialSupplierAssociationModalProps> = ({
  open,
  onOpenChange,
  suppliers,
  filteredSuppliers,
  selectedSupplierIds,
  setSelectedSupplierIds,
  supplierSearchQuery,
  setSupplierSearchQuery,
  isAssociating,
  onSave,
}) => {
  const toggleSupplier = (supplierId: string, isChecked: boolean) => {
    if (isChecked) {
      setSelectedSupplierIds((prev) => prev.filter((id) => id !== supplierId));
    } else {
      setSelectedSupplierIds((prev) => [...prev, supplierId]);
    }
  };

  const unassociatedResults = filteredSuppliers.filter(
    (s) => !suppliers.some((curr) => curr.id === s.id)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-white rounded-2xl shadow-2xl p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        <DialogHeader className="pb-4 border-b border-slate-100">
          <DialogTitle className="text-lg font-black text-procarni-blue tracking-tight">
            Asociar Proveedores
          </DialogTitle>
          <p className="text-xs text-gray-500 font-medium">
            Vincule múltiples proveedores a este material para habilitar cotizaciones.
          </p>
        </DialogHeader>

        <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-1">
          {suppliers.length > 0 && (
            <div className="space-y-2 border-b border-slate-100 pb-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Habilitados Actualmente ({suppliers.length})
              </p>
              <div className="space-y-1.5">
                {suppliers.map((s) => {
                  const isChecked = selectedSupplierIds.includes(s.id);
                  return (
                    <div
                      key={`assoc-${s.id}`}
                      onClick={() => toggleSupplier(s.id, isChecked)}
                      className={cn(
                        'flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all border',
                        isChecked
                          ? 'bg-emerald-50/20 border-emerald-200/50'
                          : 'bg-slate-50/50 border-slate-200/40 opacity-70'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id={`assoc-chk-${s.id}`}
                          checked={isChecked}
                          onCheckedChange={() => {}}
                        />
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800">{s.name}</p>
                          <p className="text-[9px] text-gray-400">{s.city || 'Sin ciudad'}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Buscar otros proveedores
            </p>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" aria-hidden="true" />
              <Input
                placeholder="Escriba nombre del proveedor..."
                className="pl-9 bg-slate-50 border-slate-200 rounded-xl h-10 text-xs focus:ring-procarni-primary/20"
                value={supplierSearchQuery}
                onChange={(e) => setSupplierSearchQuery(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              {unassociatedResults.length === 0 ? (
                <p className="text-xs text-gray-400 italic text-center py-4">
                  {supplierSearchQuery.trim()
                    ? 'No se encontraron otros proveedores.'
                    : 'Escriba para buscar y agregar proveedores.'}
                </p>
              ) : (
                unassociatedResults.map((s) => {
                  const isChecked = selectedSupplierIds.includes(s.id);
                  return (
                    <div
                      key={`search-${s.id}`}
                      onClick={() => toggleSupplier(s.id, isChecked)}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all border',
                        isChecked
                          ? 'bg-blue-50/30 border-blue-200/50'
                          : 'bg-white border-transparent hover:bg-slate-50'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id={`sup-${s.id}`}
                          checked={isChecked}
                          onCheckedChange={() => {}}
                        />
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800">{s.name}</p>
                          <p className="text-[10px] text-gray-400">{s.city || 'Sin ciudad'}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="pt-4 border-t border-slate-100 flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 bg-slate-50 hover:bg-slate-100 text-procarni-dark font-bold text-xs h-11 rounded-xl border border-slate-200"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={isAssociating}
            onClick={onSave}
            className="flex-1 bg-procarni-primary hover:bg-procarni-primary/95 text-white font-bold text-xs h-11 rounded-xl shadow-md"
          >
            {isAssociating ? 'Guardando...' : 'Guardar Asociaciones'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
