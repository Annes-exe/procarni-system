import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Package,
  Search,
  PlusCircle,
  FileText,
  MoreHorizontal,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { MaterialAssociation } from '@/hooks/useSupplierDetails';

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  FRESCA: { bg: 'bg-red-50', text: 'text-procarni-primary', border: 'border-procarni-primary/20' },
  SECA: { bg: 'bg-amber-50', text: 'text-procarni-alert', border: 'border-procarni-alert/20' },
  EMPAQUE: { bg: 'bg-blue-50', text: 'text-procarni-blue', border: 'border-procarni-blue/20' },
  ETIQUETA: { bg: 'bg-slate-100', text: 'text-procarni-dark', border: 'border-procarni-dark/20' },
};

const MATERIAL_PAGE_SIZE = 6;

interface SupplierMaterialsSectionProps {
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  filteredMaterials: MaterialAssociation[];
  paginatedMaterials: MaterialAssociation[];
  materialPage: number;
  setMaterialPage: React.Dispatch<React.SetStateAction<number>>;
  totalMaterialPages: number;
  onOpenAddMaterial: () => void;
  onViewFicha: (materialName: string) => void;
  onRemoveSingleMaterial: (supplierMaterialId: string) => void;
}

export const SupplierMaterialsSection: React.FC<SupplierMaterialsSectionProps> = ({
  searchTerm,
  setSearchTerm,
  filteredMaterials,
  paginatedMaterials,
  materialPage,
  setMaterialPage,
  totalMaterialPages,
  onOpenAddMaterial,
  onViewFicha,
  onRemoveSingleMaterial,
}) => {
  const navigate = useNavigate();
  const tableHeaderClass = 'text-[10px] uppercase tracking-wider font-bold text-slate-400 py-3';

  return (
    <div className="grid grid-cols-12 gap-8 items-start">
      <div className="col-span-12 lg:col-span-9">
        <section className="bg-white/70 backdrop-blur-xl ring-1 ring-white/60 p-5 sm:p-8 rounded-[2rem] shadow-xl shadow-gray-200/50 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <Package className="h-5 w-5 text-procarni-primary shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-procarni-dark tracking-tight">
                  Materiales Suministrados
                </h3>
                <p className="text-[11px] sm:text-xs text-gray-400">
                  Catálogo de productos que provee esta empresa ({filteredMaterials.length})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-52">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                <Input
                  aria-label="Buscar material suministrado"
                  placeholder="Buscar material..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 bg-slate-50 border-slate-200 rounded-xl h-9 text-xs focus:ring-procarni-primary/20 w-full"
                />
              </div>

              <Button
                onClick={onOpenAddMaterial}
                className="bg-procarni-secondary hover:bg-green-700 text-white font-bold text-xs rounded-xl h-9 px-3.5 shadow-md flex items-center gap-1.5 transition-all shrink-0"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Asociar</span>
              </Button>
            </div>
          </div>

          {filteredMaterials.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
              <Package className="h-8 w-8 text-gray-300 mb-2" aria-hidden="true" />
              <p className="text-xs text-gray-500 font-semibold">
                No hay materiales asociados que coincidan con la búsqueda.
              </p>
              <p className="text-[11px] text-gray-400 mt-1">
                Presiona &quot;Asociar&quot; para vincular productos del catálogo a este proveedor.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* VISTA DESKTOP: TABLA CLÁSICA (md+) */}
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabla de materiales suministrados"
                className="hidden md:block overflow-x-auto rounded-2xl border border-slate-100 bg-white/60"
              >
                <Table>
                  <TableHeader className="bg-slate-50/70">
                    <TableRow className="border-b border-slate-100">
                      <TableHead className={cn(tableHeaderClass, 'pl-4')}>Código</TableHead>
                      <TableHead className={tableHeaderClass}>Nombre del Material</TableHead>
                      <TableHead className={tableHeaderClass}>Categoría</TableHead>
                      <TableHead className={tableHeaderClass}>Unidad</TableHead>
                      <TableHead className={tableHeaderClass}>Ficha Técnica</TableHead>
                      <TableHead className={cn(tableHeaderClass, 'text-right pr-4')}>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedMaterials.map((sm) => {
                      const catColor = CATEGORY_COLORS[sm.materials.category?.toUpperCase() || ''] || {
                        bg: 'bg-slate-50',
                        text: 'text-slate-600',
                        border: 'border-slate-200',
                      };
                      return (
                        <TableRow
                          key={sm.id}
                          className="hover:bg-slate-50/50 border-b border-slate-50 last:border-none transition-colors"
                        >
                          <TableCell className="font-mono text-xs font-bold text-slate-500 pl-4 py-3">
                            {sm.materials.code || '—'}
                          </TableCell>
                          <TableCell className="py-3">
                            <button
                              type="button"
                              onClick={() => navigate(`/material/${sm.material_id}`)}
                              className="font-bold text-xs text-slate-800 hover:text-procarni-primary cursor-pointer transition-colors text-left"
                            >
                              {sm.materials.name}
                            </button>
                          </TableCell>
                          <TableCell className="py-3">
                            <Badge
                              variant="outline"
                              className={cn('text-[10px] font-bold border px-2 py-0.5', catColor.bg, catColor.text, catColor.border)}
                            >
                              {sm.materials.category || 'Sin Cat.'}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold text-slate-600 py-3">
                            {sm.units_of_measure?.name || sm.materials.unit || 'UND'}
                          </TableCell>
                          <TableCell className="py-3">
                            {sm.hasFichaResult ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => onViewFicha(sm.materials.name)}
                                className="h-7 text-[10px] font-bold text-procarni-secondary border-procarni-secondary/30 hover:bg-emerald-50 rounded-lg"
                              >
                                <FileText className="h-3 w-3 mr-1" aria-hidden="true" /> Ver Ficha
                              </Button>
                            ) : (
                              <span className="text-[10px] text-gray-400 italic">No disponible</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right pr-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-xl hover:bg-slate-100 text-slate-500"
                                  aria-label={`Opciones para ${sm.materials.name}`}
                                  title="Opciones"
                                >
                                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-44 rounded-2xl shadow-xl border border-slate-100 p-1.5"
                              >
                                <DropdownMenuItem
                                  onClick={() => navigate(`/material/${sm.material_id}`)}
                                  className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:text-procarni-blue hover:bg-slate-50"
                                >
                                  <Eye className="h-4 w-4 text-slate-400" aria-hidden="true" />
                                  <span>Ver Perfil</span>
                                </DropdownMenuItem>
                                {sm.hasFichaResult && (
                                  <DropdownMenuItem
                                    onClick={() => onViewFicha(sm.materials.name)}
                                    className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-procarni-secondary hover:bg-emerald-50"
                                  >
                                    <FileText className="h-4 w-4 text-procarni-secondary" aria-hidden="true" />
                                    <span>Ver Ficha Técnica</span>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => onRemoveSingleMaterial(sm.id)}
                                  className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-destructive hover:bg-red-50 focus:text-destructive focus:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  <span>Desvincular</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* VISTA MOBILE: TARJETAS STACKEADAS (< md) */}
              <div className="block md:hidden space-y-3">
                {paginatedMaterials.map((sm) => {
                  const catColor = CATEGORY_COLORS[sm.materials.category?.toUpperCase() || ''] || {
                    bg: 'bg-slate-50',
                    text: 'text-slate-600',
                    border: 'border-slate-200',
                  };
                  return (
                    <div
                      key={`mobile-mat-${sm.id}`}
                      className="bg-white/80 backdrop-blur-sm p-4 rounded-2xl border border-slate-100 shadow-sm space-y-2.5 transition-all"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md">
                            {sm.materials.code || 'S/C'}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn('text-[9px] font-bold border px-1.5 py-0.5', catColor.bg, catColor.text, catColor.border)}
                          >
                            {sm.materials.category || 'Sin Cat.'}
                          </Badge>
                        </div>
                        <div onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg shrink-0 -mt-1 -mr-1"
                                aria-label={`Opciones para ${sm.materials.name}`}
                                title="Opciones"
                              >
                                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="w-44 rounded-2xl shadow-xl border border-slate-100 p-1.5"
                            >
                              <DropdownMenuItem
                                onClick={() => navigate(`/material/${sm.material_id}`)}
                                className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:text-procarni-blue hover:bg-slate-50"
                              >
                                <Eye className="h-4 w-4 text-slate-400" aria-hidden="true" />
                                <span>Ver Perfil</span>
                              </DropdownMenuItem>
                              {sm.hasFichaResult && (
                                <DropdownMenuItem
                                  onClick={() => onViewFicha(sm.materials.name)}
                                  className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-procarni-secondary hover:bg-emerald-50"
                                >
                                  <FileText className="h-4 w-4 text-procarni-secondary" aria-hidden="true" />
                                  <span>Ver Ficha Técnica</span>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => onRemoveSingleMaterial(sm.id)}
                                className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-destructive hover:bg-red-50 focus:text-destructive focus:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                <span>Desvincular</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/material/${sm.material_id}`)}
                        className="font-bold text-xs text-slate-900 leading-snug cursor-pointer hover:text-procarni-primary transition-colors text-left"
                      >
                        {sm.materials.name}
                      </button>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100/80 text-xs">
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                          <span>Unidad:</span>
                          <span className="font-mono font-bold text-slate-700">
                            {sm.units_of_measure?.name || sm.materials.unit || 'UND'}
                          </span>
                        </div>

                        {sm.hasFichaResult ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onViewFicha(sm.materials.name)}
                            className="h-7 text-[10px] font-bold text-procarni-secondary border-procarni-secondary/30 hover:bg-emerald-50 rounded-lg px-2"
                          >
                            <FileText className="h-3 w-3 mr-1" aria-hidden="true" /> Ficha Técnica
                          </Button>
                        ) : (
                          <span className="text-[10px] text-gray-400 italic">Sin ficha</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PAGINACIÓN MÓVIL (< md) */}
              {totalMaterialPages > 1 && (
                <div className="flex md:hidden items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-[10px] text-slate-400 font-mono">
                    {(materialPage - 1) * MATERIAL_PAGE_SIZE + 1}–
                    {Math.min(materialPage * MATERIAL_PAGE_SIZE, filteredMaterials.length)} de {filteredMaterials.length}
                  </span>

                  <div className="flex items-center gap-1 bg-slate-50 border border-slate-200/80 rounded-xl p-0.5 shadow-sm">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={materialPage <= 1}
                      onClick={() => setMaterialPage((p) => Math.max(1, p - 1))}
                      className="h-7 w-7 rounded-lg text-slate-600 disabled:opacity-20"
                      aria-label="Página anterior"
                      title="Página anterior"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <span className="text-[10px] font-bold text-slate-700 px-1 font-mono">
                      {materialPage} / {totalMaterialPages}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={materialPage >= totalMaterialPages}
                      onClick={() => setMaterialPage((p) => Math.min(totalMaterialPages, p + 1))}
                      className="h-7 w-7 rounded-lg text-slate-600 disabled:opacity-20"
                      aria-label="Página siguiente"
                      title="Página siguiente"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Columna Derecha Alineada con Materiales */}
      <div className="col-span-12 lg:col-span-3">
        {totalMaterialPages > 1 ? (
          <div className="p-6 bg-white/70 backdrop-blur-xl ring-1 ring-white/60 rounded-[2rem] shadow-xl shadow-gray-200/50 space-y-4 animate-in fade-in sticky top-6">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-procarni-primary" aria-hidden="true" />
                <span className="font-extrabold text-xs text-procarni-dark uppercase tracking-wider">
                  Páginas de Materiales
                </span>
              </div>
              <Badge variant="outline" className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700">
                {filteredMaterials.length} ítems
              </Badge>
            </div>

            <div className="space-y-3">
              <p className="text-[11px] text-gray-500 font-medium">Selecciona libremente la página que deseas visualizar:</p>

              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: totalMaterialPages }, (_, i) => i + 1).map((pageNum) => (
                  <Button
                    key={`page-btn-${pageNum}`}
                    variant={materialPage === pageNum ? 'default' : 'outline'}
                    onClick={() => setMaterialPage(pageNum)}
                    className={cn(
                      'h-8 font-mono text-xs font-bold rounded-xl transition-all',
                      materialPage === pageNum
                        ? 'bg-procarni-primary text-white shadow-md shadow-procarni-primary/20 scale-105'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    )}
                  >
                    {pageNum}
                  </Button>
                ))}
              </div>

              {totalMaterialPages > 5 && (
                <div className="pt-1">
                  <Select value={String(materialPage)} onValueChange={(val) => setMaterialPage(Number(val))}>
                    <SelectTrigger aria-label="Ir a la página" className="w-full bg-slate-50 border-slate-200 rounded-xl h-8 text-xs">
                      <SelectValue placeholder="Ir a la página..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-56">
                      {Array.from({ length: totalMaterialPages }, (_, i) => i + 1).map((pageNum) => (
                        <SelectItem key={`select-page-${pageNum}`} value={String(pageNum)} className="text-xs">
                          Página {pageNum} de {totalMaterialPages}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={materialPage <= 1}
                  onClick={() => setMaterialPage((p) => Math.max(1, p - 1))}
                  className="h-8 text-xs font-bold rounded-xl border-slate-200 text-slate-600 disabled:opacity-30 px-2.5"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-0.5" aria-hidden="true" /> Ant.
                </Button>
                <span className="text-[10px] font-bold text-slate-500 font-mono">
                  {materialPage} / {totalMaterialPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={materialPage >= totalMaterialPages}
                  onClick={() => setMaterialPage((p) => Math.min(totalMaterialPages, p + 1))}
                  className="h-8 text-xs font-bold rounded-xl border-slate-200 text-slate-600 disabled:opacity-30 px-2.5"
                >
                  Sig. <ChevronRight className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
