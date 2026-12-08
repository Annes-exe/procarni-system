import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, PlusCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CatalogMaterialItem } from '@/hooks/useSupplierDetails';

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  FRESCA: { bg: 'bg-red-50', text: 'text-procarni-primary', border: 'border-procarni-primary/20' },
  SECA: { bg: 'bg-amber-50', text: 'text-procarni-alert', border: 'border-procarni-alert/20' },
  EMPAQUE: { bg: 'bg-blue-50', text: 'text-procarni-blue', border: 'border-procarni-blue/20' },
  ETIQUETA: { bg: 'bg-slate-100', text: 'text-procarni-dark', border: 'border-procarni-dark/20' },
};

interface CategoryItem {
  id: string;
  name: string;
}

interface SupplierMaterialAssociationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  materialSearchQuery: string;
  setMaterialSearchQuery: (val: string) => void;
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (val: string) => void;
  categories: CategoryItem[];
  allCatalogMaterials: CatalogMaterialItem[];
  selectedMaterialIds: string[];
  setSelectedMaterialIds: React.Dispatch<React.SetStateAction<string[]>>;
  isAssociating: boolean;
  onSave: () => void;
  onOpenCreateMaterial: () => void;
}

export const SupplierMaterialAssociationModal: React.FC<SupplierMaterialAssociationModalProps> = ({
  open,
  onOpenChange,
  materialSearchQuery,
  setMaterialSearchQuery,
  selectedCategoryFilter,
  setSelectedCategoryFilter,
  categories,
  allCatalogMaterials,
  selectedMaterialIds,
  setSelectedMaterialIds,
  isAssociating,
  onSave,
  onOpenCreateMaterial,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-white rounded-3xl shadow-2xl p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        <DialogHeader className="pb-3 border-b border-slate-100">
          <DialogTitle className="text-lg font-black text-procarni-blue tracking-tight">
            Asociar Materiales al Proveedor
          </DialogTitle>
          <p className="text-xs text-gray-500 font-medium">
            Busque por nombre, código o categoría para vincular materiales, o cree uno nuevo al instante.
          </p>
        </DialogHeader>

        <div className="space-y-3 py-3 max-h-[65vh] overflow-y-auto pr-1">
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" aria-hidden="true" />
              <Input
                aria-label="Buscar material en catálogo"
                placeholder="Buscar por nombre, código o categoría..."
                className="pl-9 bg-slate-50 border-slate-200 rounded-xl h-10 text-xs focus:ring-procarni-primary/20"
                value={materialSearchQuery}
                onChange={(e) => setMaterialSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1">
                <Select value={selectedCategoryFilter} onValueChange={setSelectedCategoryFilter}>
                  <SelectTrigger aria-label="Filtrar por categoría" className="bg-slate-50 border-slate-200 rounded-xl h-9 text-xs">
                    <SelectValue placeholder="Todas las categorías" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 rounded-xl">
                    <SelectItem value="ALL" className="text-xs font-bold">
                      Todas las Categorías
                    </SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name} className="text-xs">
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenCreateMaterial}
                className="h-9 px-3 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 text-procarni-dark shrink-0"
              >
                <PlusCircle className="h-3.5 w-3.5 mr-1 text-procarni-secondary" aria-hidden="true" />
                Crear Ítem
              </Button>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium px-1">
              <span>Seleccionados: {selectedMaterialIds.length}</span>
              <span>Resultados: {allCatalogMaterials.length}</span>
            </div>

            {allCatalogMaterials.length === 0 ? (
              <div className="text-center py-8 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-2">
                <p className="text-xs text-gray-500 font-medium">
                  No se encontraron materiales en el catálogo{' '}
                  {selectedCategoryFilter !== 'ALL' ? `para "${selectedCategoryFilter}"` : ''}.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenCreateMaterial}
                  className="h-8 text-xs font-bold bg-procarni-primary hover:bg-procarni-primary/90 text-white rounded-xl shadow-sm"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                  Crear nuevo material en el catálogo
                </Button>
              </div>
            ) : (
              allCatalogMaterials.map((mat) => {
                const isChecked = selectedMaterialIds.includes(mat.id);
                const catColor = CATEGORY_COLORS[mat.category?.toUpperCase() || ''] || {
                  bg: 'bg-slate-50',
                  text: 'text-slate-600',
                  border: 'border-slate-200',
                };
                return (
                  <div
                    key={`mat-item-${mat.id}`}
                    onClick={() => {
                      if (isChecked) {
                        setSelectedMaterialIds(selectedMaterialIds.filter((itemId) => itemId !== mat.id));
                      } else {
                        setSelectedMaterialIds([...selectedMaterialIds, mat.id]);
                      }
                    }}
                    className={cn(
                      'flex items-center justify-between p-2.5 rounded-2xl cursor-pointer transition-all border',
                      isChecked
                        ? 'bg-emerald-50/40 border-emerald-300 shadow-sm'
                        : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50/80'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Checkbox checked={isChecked} onCheckedChange={() => {}} className="rounded-md" />
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-800 truncate">{mat.name}</p>
                        <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-gray-400 font-mono">
                          {mat.code && (
                            <span className="bg-slate-100 text-slate-700 px-1 py-0.2 rounded font-bold">{mat.code}</span>
                          )}
                          <Badge
                            variant="outline"
                            className={cn('text-[9px] font-bold border px-1.5 py-0', catColor.bg, catColor.text, catColor.border)}
                          >
                            {mat.category || 'Sin cat.'}
                          </Badge>
                          <span>• {mat.unit || 'UND'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100 flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 bg-slate-50 hover:bg-slate-100 text-procarni-dark font-bold text-xs py-4 rounded-xl border border-slate-200"
          >
            Cerrar
          </Button>
          <Button
            type="button"
            disabled={isAssociating}
            onClick={onSave}
            className="flex-1 bg-procarni-primary hover:bg-procarni-primary/95 text-white font-bold text-xs py-4 rounded-xl shadow-md"
          >
            {isAssociating ? <Loader2 className="h-4 w-4 animate-spin mr-1" aria-hidden="true" /> : null}
            {isAssociating ? 'Guardando...' : 'Guardar Asociaciones'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
