import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Search,
  Building2,
  ChevronDown,
  PlusCircle,
  ChevronsUpDown,
  Star,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Supplier } from '@/integrations/supabase/types';
import { CatalogMaterialOption, normalizeText } from '@/utils/invoiceOcrParser';

export const SearchableMaterialSelect: React.FC<{
  selectedMaterial: CatalogMaterialOption | null;
  onSelect: (material: CatalogMaterialOption) => void;
  availableMaterials: CatalogMaterialOption[];
  placeholder?: string;
  isMatched: boolean;
  onCreateClick?: () => void;
}> = ({
  selectedMaterial,
  onSelect,
  availableMaterials,
  placeholder = 'Buscar material...',
  isMatched,
  onCreateClick,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    let list = availableMaterials;

    if (categoryFilter !== 'ALL') {
      list = list.filter(
        (m) => m.category && m.category.toUpperCase() === categoryFilter.toUpperCase()
      );
    }

    if (!search.trim()) {
      return list.slice(0, 200);
    }

    const queryNormalized = normalizeText(search);
    const words = queryNormalized.split(/\s+/).filter(Boolean);

    const matches = list.filter((m) => {
      const normName = normalizeText(m.name || '');
      const normCode = normalizeText(m.code || '');
      const normCategory = normalizeText(m.category || '');
      const aliases = (m.search_aliases || []).map((a) => normalizeText(a));

      return words.every(
        (word) =>
          normName.includes(word) ||
          normCode.includes(word) ||
          normCategory.includes(word) ||
          aliases.some((a) => a.includes(word))
      );
    });

    return matches.slice(0, 200);
  }, [availableMaterials, search, categoryFilter]);

  const { associatedList, othersList } = useMemo(() => {
    const assoc: CatalogMaterialOption[] = [];
    const others: CatalogMaterialOption[] = [];

    filtered.forEach((m) => {
      if (m.isSupplierAssociated) {
        assoc.push(m);
      } else {
        others.push(m);
      }
    });

    return { associatedList: assoc, othersList: others };
  }, [filtered]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={`w-full justify-between h-9 text-xs rounded-xl px-2.5 font-bold border transition-all text-left ${
            isMatched
              ? 'border-slate-200 text-slate-900 bg-slate-50/50 hover:bg-slate-100/80 hover:border-slate-300'
              : 'border-amber-400 text-amber-900 bg-amber-50 hover:bg-amber-100/80 ring-1 ring-amber-200'
          }`}
        >
          <span className="truncate flex-1 pr-1">
            {selectedMaterial ? (
              <span className="flex items-center gap-1.5 truncate">
                <span className="truncate">{selectedMaterial.name}</span>
                {selectedMaterial.code && (
                  <span className="text-[10px] font-mono text-slate-400 font-normal">
                    ({selectedMaterial.code})
                  </span>
                )}
              </span>
            ) : (
              <span className="text-amber-700 font-medium italic flex items-center gap-1">
                <Search className="h-3 w-3 inline shrink-0" aria-hidden="true" /> {placeholder}
              </span>
            )}
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[360px] sm:w-[460px] p-0 rounded-2xl shadow-2xl border-slate-200 z-[9999]"
        align="start"
      >
        <div className="p-2.5 border-b border-slate-100 bg-slate-50/70 space-y-2">
          <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200">
            <Search className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            <Input
              placeholder="Buscar material por nombre, código o alias..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-7 text-xs border-none bg-transparent shadow-none focus-visible:ring-0 p-0"
              autoFocus
            />
            {search && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearch('')}
                className="text-slate-400 hover:text-slate-600 text-xs px-1"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[10px]">
            {['ALL', 'SECA', 'FRESCA', 'EMPAQUE', 'EQUIPOS'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2 py-0.5 rounded-md font-bold transition-all shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat === 'ALL' ? 'TODAS' : cat}
              </button>
            ))}
          </div>

          {onCreateClick && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setOpen(false);
                onCreateClick();
              }}
              className="w-full justify-center text-xs font-bold text-procarni-primary bg-procarni-primary/5 hover:bg-procarni-primary/10 border-procarni-primary/20 h-8 rounded-xl gap-1.5"
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              + Crear Nuevo Material en Catálogo
            </Button>
          )}
        </div>

        <div className="max-h-72 overflow-y-auto p-1.5 text-xs space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs space-y-1">
              <p className="font-semibold">No se encontraron materiales</p>
              <p className="text-[11px] text-slate-400">
                Prueba con otra palabra o elimina los filtros.
              </p>
            </div>
          ) : (
            <>
              {associatedList.length > 0 && (
                <div className="space-y-0.5">
                  <div className="px-2 py-1 text-[10px] font-black uppercase text-emerald-800 bg-emerald-50 rounded-lg flex items-center gap-1">
                    <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" aria-hidden="true" />
                    Asociados a este Proveedor ({associatedList.length})
                  </div>
                  {associatedList.map((mat) => {
                    const isSelected = selectedMaterial?.id === mat.id;
                    return (
                      <div
                        key={mat.id}
                        onClick={() => {
                          onSelect(mat);
                          setOpen(false);
                        }}
                        className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-procarni-primary/10 text-procarni-primary font-bold'
                            : 'hover:bg-slate-100 text-slate-800 font-medium'
                        }`}
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <p className="text-xs truncate font-bold text-slate-900">{mat.name}</p>
                          <div className="flex gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                            {mat.code && (
                              <span>
                                Ref: <strong>{mat.code}</strong>
                              </span>
                            )}
                            {mat.category && (
                              <span className="bg-slate-100 px-1 rounded">{mat.category}</span>
                            )}
                            {mat.unit && <span>Ud: {mat.unit}</span>}
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-procarni-primary" aria-hidden="true" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {othersList.length > 0 && (
                <div className="space-y-0.5 pt-1">
                  {associatedList.length > 0 && (
                    <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">
                      Otros Materiales del Catálogo ({othersList.length})
                    </div>
                  )}
                  {othersList.map((mat) => {
                    const isSelected = selectedMaterial?.id === mat.id;
                    return (
                      <div
                        key={mat.id}
                        onClick={() => {
                          onSelect(mat);
                          setOpen(false);
                        }}
                        className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-procarni-primary/10 text-procarni-primary font-bold'
                            : 'hover:bg-slate-100 text-slate-800 font-medium'
                        }`}
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <p className="text-xs truncate font-bold text-slate-900">{mat.name}</p>
                          <div className="flex gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                            {mat.code && (
                              <span>
                                Ref: <strong>{mat.code}</strong>
                              </span>
                            )}
                            {mat.category && (
                              <span className="bg-slate-100 px-1 rounded">{mat.category}</span>
                            )}
                            {mat.unit && <span>Ud: {mat.unit}</span>}
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-procarni-primary" aria-hidden="true" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-2 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-500 font-mono text-center">
          Mostrando {filtered.length} de {availableMaterials.length} materiales disponibles
        </div>
      </PopoverContent>
    </Popover>
  );
};

export const SearchableSupplierSelectScanner: React.FC<{
  selectedSupplierId?: string;
  availableSuppliers: Supplier[];
  onSelect: (supplier: Supplier) => void;
}> = ({ selectedSupplierId, availableSuppliers, onSelect }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selectedSupplier = useMemo(() => {
    return availableSuppliers.find((s) => s.id === selectedSupplierId);
  }, [availableSuppliers, selectedSupplierId]);

  const filtered = useMemo(() => {
    if (!search.trim()) return availableSuppliers.slice(0, 100);
    const q = normalizeText(search);
    const words = q.split(/\s+/).filter(Boolean);

    return availableSuppliers
      .filter((s) => {
        const normName = normalizeText(s.name || '');
        const normRif = normalizeText(s.rif || '');
        return words.every((w) => normName.includes(w) || normRif.includes(w));
      })
      .slice(0, 100);
  }, [availableSuppliers, search]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 text-xs rounded-xl bg-white border-slate-200 text-slate-700 gap-1.5 font-medium"
        >
          <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="truncate max-w-[150px]">
            {selectedSupplier ? selectedSupplier.name : 'Asignar Existente'}
          </span>
          <ChevronDown className="h-3 w-3 opacity-50" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[300px] p-2 space-y-2 rounded-2xl shadow-xl border border-slate-100"
        align="end"
      >
        <Input
          type="text"
          placeholder="Buscar proveedor o RIF..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 text-xs bg-slate-50"
        />
        <div className="max-h-[200px] overflow-y-auto space-y-1 pr-1">
          {filtered.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onSelect(s);
                setOpen(false);
              }}
              className={cn(
                'w-full text-left p-2 rounded-xl text-xs flex flex-col hover:bg-slate-50 transition-colors',
                selectedSupplierId === s.id && 'bg-procarni-primary/10 font-bold text-procarni-primary'
              )}
            >
              <span className="truncate">{s.name}</span>
              <span className="text-[10px] text-slate-400 font-mono">RIF: {s.rif || 'S/N'}</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-[11px] text-slate-400 italic text-center py-3">
              No hay proveedores coincidentes.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
