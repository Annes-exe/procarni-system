import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sparkles,
  Check,
  Trash2,
  Plus,
  FileText,
  AlertCircle,
  PlusCircle,
} from 'lucide-react';
import {
  CatalogMaterialOption,
  ExtractedLineItem,
  UNIT_REGEX,
} from '@/utils/invoiceOcrParser';
import { SearchableMaterialSelect } from './ScannerSelects';

interface ScannerItemsSectionProps {
  items: ExtractedLineItem[];
  currency: 'USD' | 'VES' | 'EUR';
  extractionMethod: 'gemini' | 'regex' | null;
  combinedAvailableMaterials: CatalogMaterialOption[];
  onAddManualLine: () => void;
  onUpdateItem: (id: string, updates: Partial<ExtractedLineItem>) => void;
  onRemoveItem: (id: string) => void;
  onOpenMaterialCreation: (item: ExtractedLineItem) => void;
}

export const ScannerItemsSection: React.FC<ScannerItemsSectionProps> = ({
  items,
  currency,
  extractionMethod,
  combinedAvailableMaterials,
  onAddManualLine,
  onUpdateItem,
  onRemoveItem,
  onOpenMaterialCreation,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <div>
          <h4 className="font-bold text-sm text-procarni-dark flex items-center gap-2 flex-wrap">
            <span>
              Ítems Detectados ({items.filter((i) => i.matchedMaterial).length}/{items.length})
            </span>
            {extractionMethod === 'gemini' && (
              <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[10px] font-bold gap-1 px-2 py-0.5 rounded-lg shadow-sm">
                <Sparkles className="h-3 w-3 text-purple-600" aria-hidden="true" />
                IA Gemini 1.5 Flash
              </Badge>
            )}
            {extractionMethod === 'regex' && (
              <Badge className="bg-slate-100 text-slate-700 border-slate-200 text-[10px] font-medium gap-1 px-2 py-0.5 rounded-lg">
                <FileText className="h-3 w-3 text-slate-500" aria-hidden="true" />
                OCR Local (Regex)
              </Badge>
            )}
          </h4>
          <p className="text-[11px] text-slate-500 text-pretty">
            Verifica, empareja o crea nuevos materiales antes de importarlos a la orden de compra.
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onAddManualLine}
          className="text-xs text-procarni-primary hover:bg-procarni-primary/10 h-9 rounded-xl flex items-center gap-1 font-semibold"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Agregar Fila Manual
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="p-8 border border-dashed border-slate-200 bg-white rounded-2xl text-center space-y-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-full w-fit mx-auto">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h5 className="font-bold text-sm text-procarni-dark">
              No se identificaron líneas de productos automáticamente
            </h5>
            <p className="text-xs text-slate-500 max-w-md mx-auto text-pretty">
              Puedes agregar filas manualmente con el botón de abajo o revisar el texto OCR extraído.
            </p>
          </div>
          <Button
            type="button"
            onClick={onAddManualLine}
            variant="outline"
            className="text-xs border-procarni-primary text-procarni-primary hover:bg-procarni-primary/10 rounded-xl h-9"
          >
            <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
            Agregar Fila Manual
          </Button>
        </div>
      ) : (
        <>
          {/* Desktop View: Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Ítems detectados en la factura"
            className="hidden md:block rounded-2xl border border-slate-100 overflow-x-auto bg-white shadow-sm max-h-[440px] overflow-y-auto focus:outline-none focus:ring-2 focus:ring-procarni-primary/20"
          >
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400 tracking-wider sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-3 w-[90px]">Estado</th>
                  <th className="py-3 px-3 min-w-[360px]">Material Detectado / Asignado</th>
                  <th className="py-3 px-3 w-[110px]">Cant.</th>
                  <th className="py-3 px-3 w-[120px]">Unidad</th>
                  <th className="py-3 px-3 w-[140px] text-right">Precio ({currency})</th>
                  <th className="py-3 px-3 w-[50px]">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3">
                      {item.status === 'matched' ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                          <Check className="h-3 w-3 mr-0.5" aria-hidden="true" /> OK
                        </Badge>
                      ) : item.status === 'partial' ? (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-bold">
                          Sugerido
                        </Badge>
                      ) : (
                        <Badge className="bg-red-50 text-red-700 border-red-200 text-[10px] font-bold">
                          Revisar
                        </Badge>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 min-w-0">
                            <SearchableMaterialSelect
                              selectedMaterial={item.matchedMaterial}
                              availableMaterials={combinedAvailableMaterials}
                              isMatched={item.status === 'matched'}
                              onSelect={(m) =>
                                onUpdateItem(item.id, {
                                  matchedMaterial: m,
                                  status: m ? 'matched' : 'unmatched',
                                })
                              }
                              onCreateClick={() => onOpenMaterialCreation(item)}
                            />
                          </div>

                          {!item.matchedMaterial && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onOpenMaterialCreation(item)}
                              title="Crear este material en el catálogo"
                              className="h-9 px-2.5 text-[11px] font-bold text-procarni-primary border-procarni-primary/30 hover:bg-procarni-primary hover:text-white rounded-xl shrink-0 flex items-center gap-1 shadow-sm"
                            >
                              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Crear
                            </Button>
                          )}
                        </div>

                        {item.originalText && (
                          <p
                            className="text-[10px] text-slate-400 italic truncate max-w-xl"
                            title={item.originalText}
                          >
                            Texto OCR: "{item.originalText.replace(/\n/g, ' ')}"
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        aria-label={`Cantidad para ${item.rawMaterialName || 'ítem'}`}
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })
                        }
                        className="h-9 text-xs font-mono font-bold tabular-nums bg-slate-50/50"
                      />
                    </td>

                    <td className="py-2.5 px-3">
                      <Select
                        value={item.unitName}
                        onValueChange={(val) => onUpdateItem(item.id, { unitName: val })}
                      >
                        <SelectTrigger
                          aria-label={`Unidad para ${item.rawMaterialName || 'ítem'}`}
                          className="h-9 text-xs bg-slate-50/50"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.keys(UNIT_REGEX).map((u) => (
                            <SelectItem key={u} value={u}>
                              {u}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        aria-label={`Precio unitario para ${item.rawMaterialName || 'ítem'}`}
                        value={item.unitPrice}
                        onChange={(e) =>
                          onUpdateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })
                        }
                        className="h-9 text-xs font-mono font-bold tabular-nums text-right bg-slate-50/50"
                      />
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Eliminar fila ${item.rawMaterialName || ''}`}
                        onClick={() => onRemoveItem(item.id)}
                        className="h-8 w-8 text-slate-400 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile View: Stacked Cards */}
          <div className="block md:hidden space-y-3 max-h-[460px] overflow-y-auto pr-0.5">
            {items.map((item, idx) => {
              const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border transition-all space-y-3 ${
                    item.status === 'matched'
                      ? 'bg-white border-slate-200/90 shadow-sm'
                      : 'bg-amber-50/20 border-amber-300 shadow-sm ring-1 ring-amber-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg">
                        #{idx + 1}
                      </span>
                      {item.status === 'matched' ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                          <Check className="h-3 w-3 mr-0.5" aria-hidden="true" /> OK
                        </Badge>
                      ) : item.status === 'partial' ? (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-bold">
                          Sugerido
                        </Badge>
                      ) : (
                        <Badge className="bg-red-50 text-red-700 border-red-200 text-[10px] font-bold">
                          Revisar
                        </Badge>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Eliminar fila ${idx + 1}`}
                      onClick={() => onRemoveItem(item.id)}
                      className="h-9 w-9 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Material Asignado
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <SearchableMaterialSelect
                          selectedMaterial={item.matchedMaterial}
                          availableMaterials={combinedAvailableMaterials}
                          isMatched={item.status === 'matched'}
                          onSelect={(m) =>
                            onUpdateItem(item.id, {
                              matchedMaterial: m,
                              status: m ? 'matched' : 'unmatched',
                            })
                          }
                          onCreateClick={() => onOpenMaterialCreation(item)}
                        />
                      </div>

                      {!item.matchedMaterial && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onOpenMaterialCreation(item)}
                          title="Crear este material en el catálogo"
                          className="h-9 px-3 text-xs font-bold text-procarni-primary border-procarni-primary/30 hover:bg-procarni-primary hover:text-white rounded-xl shrink-0 flex items-center gap-1 shadow-sm"
                        >
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Crear
                        </Button>
                      )}
                    </div>

                    {item.originalText && (
                      <p className="text-[10px] text-slate-400 italic break-words line-clamp-2">
                        Texto OCR: "{item.originalText.replace(/\n/g, ' ')}"
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                        Cant.
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })
                        }
                        className="h-10 text-xs font-mono font-bold tabular-nums bg-slate-50/50 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                        Unidad
                      </label>
                      <Select
                        value={item.unitName}
                        onValueChange={(val) => onUpdateItem(item.id, { unitName: val })}
                      >
                        <SelectTrigger className="h-10 text-xs bg-slate-50/50 rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.keys(UNIT_REGEX).map((u) => (
                            <SelectItem key={u} value={u}>
                              {u}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1 text-right">
                        Precio ({currency})
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) =>
                          onUpdateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })
                        }
                        className="h-10 text-xs font-mono font-bold tabular-nums text-right bg-slate-50/50 rounded-xl"
                      />
                    </div>
                  </div>

                  {lineTotal > 0 && (
                    <div className="flex justify-between items-center text-[11px] pt-1 text-slate-500 font-medium">
                      <span>Subtotal línea:</span>
                      <span className="font-mono font-bold tabular-nums text-slate-800">
                        {currency}{' '}
                        {lineTotal.toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
