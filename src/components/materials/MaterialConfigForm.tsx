import React from 'react';
import { Settings, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import SmartSearch from '@/components/SmartSearch';
import type { MaterialRecord, SpecialStructureType } from '@/hooks/useMaterialGeneralProfile';

interface CategoryOption {
  id: string;
  name: string;
}

interface UnitOption {
  id: string;
  name: string;
}

interface SmartSearchItem {
  id: string;
  name: string;
  group?: string;
}

interface MaterialConfigFormProps {
  isNew: boolean;
  material: MaterialRecord | null | undefined;
  materialName: string;
  setMaterialName: (val: string) => void;
  selectedCategory: string;
  setSelectedCategory: (val: string) => void;
  categories: CategoryOption[];
  isLoadingCategories: boolean;
  selectedUnitId: string;
  setSelectedUnitId: (val: string) => void;
  filteredUnits: UnitOption[];
  isActive: boolean;
  setIsActive: (val: boolean) => void;
  isExempt: boolean;
  setIsExempt: (val: boolean) => void;
  isMasterLocal: boolean;
  setIsMasterLocal: (val: boolean) => void;
  selectedParentId: string;
  setSelectedParentId: (val: string) => void;
  selectedParentName: string;
  setSelectedParentName: (val: string) => void;
  showSearch: boolean;
  setShowSearch: (val: boolean) => void;
  fetchMasterMaterials: (query: string) => Promise<SmartSearchItem[]>;
  nameProvided: string;
  setNameProvided: (val: string) => void;
  color: string;
  setColor: (val: string) => void;
  brand: string;
  setBrand: (val: string) => void;
  specialStructure: SpecialStructureType;
  setSpecialStructure: (val: SpecialStructureType) => void;
  tripaTipo: string;
  setTripaTipo: (val: string) => void;
  tripaMedida: string;
  setTripaMedida: (val: string) => void;
  tripaColor: string;
  setTripaColor: (val: string) => void;
  tripaMetros: string;
  setTripaMetros: (val: string) => void;
  tripaVariaciones: string[];
  setTripaVariaciones: (val: string[]) => void;
  btPrefix: string;
  setBtPrefix: (val: string) => void;
  btTipo: string;
  setBtTipo: (val: string) => void;
  btMedidaValor: string;
  setBtMedidaValor: (val: string) => void;
  btMedidaUnidad: string;
  setBtMedidaUnidad: (val: string) => void;
  btColor: string;
  setBtColor: (val: string) => void;
  btMicra: string;
  setBtMicra: (val: string) => void;
  btUso: string;
  setBtUso: (val: string) => void;
  btVariaciones: string[];
  setBtVariaciones: (val: string[]) => void;
}

export const MaterialConfigForm: React.FC<MaterialConfigFormProps> = ({
  isNew,
  material,
  materialName,
  setMaterialName,
  selectedCategory,
  setSelectedCategory,
  categories,
  isLoadingCategories,
  selectedUnitId,
  setSelectedUnitId,
  filteredUnits,
  isActive,
  setIsActive,
  isExempt,
  setIsExempt,
  isMasterLocal,
  setIsMasterLocal,
  selectedParentId,
  setSelectedParentId,
  selectedParentName,
  setSelectedParentName,
  showSearch,
  setShowSearch,
  fetchMasterMaterials,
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
  btVariaciones,
  setBtVariaciones,
}) => {
  return (
    <section className="bg-white/70 backdrop-blur-xl ring-1 ring-white/60 p-8 rounded-[2rem] shadow-2xl shadow-gray-200/50">
      <div className="flex items-center gap-3 mb-6 pb-3 border-b border-slate-100">
        <Settings className="h-5 w-5 text-procarni-primary" aria-hidden="true" />
        <h3 className="font-extrabold text-lg text-procarni-dark tracking-tight">
          Ficha y Configuración del Ítem
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-5">
          {selectedCategory === 'EMPAQUE' && (
            <div className="space-y-1.5 mb-4">
              <Label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
                Nomenclatura Estructurada de Empaque
              </Label>
              <Select
                value={specialStructure}
                onValueChange={(val) => setSpecialStructure(val as SpecialStructureType)}
              >
                <SelectTrigger className="bg-slate-50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Texto Libre (Sin Estructurar)</SelectItem>
                  <SelectItem value="TRIPAS">Tripas de Empaque</SelectItem>
                  <SelectItem value="BOLSAS_TERMO">Bolsas / Termoformados</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {specialStructure === 'TRIPAS' && selectedCategory === 'EMPAQUE' ? (
            <div className="space-y-4 p-5 bg-slate-50/40 border border-slate-200/60 rounded-[1.5rem] shadow-inner mb-4">
              {!isNew && material?.name && (
                <div className="p-3.5 bg-amber-50/50 border border-amber-200/40 rounded-xl text-xs space-y-1">
                  <p className="font-bold text-amber-800 uppercase tracking-wider text-[9px]">
                    Nombre Anterior (Referencia/Guía)
                  </p>
                  <p className="font-mono text-slate-700 bg-white/80 p-2.5 rounded-lg border border-slate-200/40 break-all select-all font-semibold">
                    {material.name}
                  </p>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">
                  Vista Previa del Nombre Consolidado
                </Label>
                <div className="p-3.5 bg-slate-900 text-white rounded-xl font-mono text-xs font-bold break-all select-all tracking-tight leading-relaxed">
                  {materialName || 'TRIPAS...'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Tipo de Tripa
                  </Label>
                  <Select value={tripaTipo} onValueChange={setTripaTipo}>
                    <SelectTrigger className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['PLASTICA', 'CELULOSA', 'FIBROSA', 'COLAGENO', 'CERO MERMA'].map((tipo) => (
                        <SelectItem key={tipo} value={tipo}>
                          {tipo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Medida (Ej: 90X300)
                  </Label>
                  <Input
                    placeholder="Ej: 90X300"
                    value={tripaMedida}
                    onChange={(e) => setTripaMedida(e.target.value.toUpperCase().replace(/\*/g, 'X'))}
                    className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Color
                  </Label>
                  <Input
                    placeholder="Ej: ROJO, AMARILLO..."
                    value={tripaColor}
                    onChange={(e) => setTripaColor(e.target.value)}
                    className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20"
                  />
                </div>

                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Metros por Caja
                  </Label>
                  <Input
                    placeholder="Ej: 500"
                    value={tripaMetros}
                    onChange={(e) => setTripaMetros(e.target.value)}
                    className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20"
                  />
                </div>

                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Variación (Selección Múltiple)
                  </Label>
                  <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-white border border-slate-200 rounded-xl">
                    {['CORRUGADA', 'LISA', 'TIMBRADA'].map((v) => {
                      const checked = tripaVariaciones.includes(v);
                      return (
                        <label
                          key={v}
                          className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none min-h-[28px]"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(isChecked) => {
                              if (isChecked) {
                                setTripaVariaciones([...tripaVariaciones, v]);
                              } else {
                                setTripaVariaciones(tripaVariaciones.filter((item) => item !== v));
                              }
                            }}
                          />
                          {v}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : specialStructure === 'BOLSAS_TERMO' && selectedCategory === 'EMPAQUE' ? (
            <div className="space-y-4 p-5 bg-slate-50/40 border border-slate-200/60 rounded-[1.5rem] shadow-inner mb-4">
              {!isNew && material?.name && (
                <div className="p-3.5 bg-amber-50/50 border border-amber-200/40 rounded-xl text-xs space-y-1">
                  <p className="font-bold text-amber-800 uppercase tracking-wider text-[9px]">
                    Nombre Anterior (Referencia/Guía)
                  </p>
                  <p className="font-mono text-slate-700 bg-white/80 p-2.5 rounded-lg border border-slate-200/40 break-all select-all font-semibold">
                    {material.name}
                  </p>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">
                  Vista Previa del Nombre Consolidado
                </Label>
                <div className="p-3.5 bg-slate-900 text-white rounded-xl font-mono text-xs font-bold break-all select-all tracking-tight leading-relaxed">
                  {materialName || 'BOLSAS / TERMOFORMADO...'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Prefijo
                  </Label>
                  <Select value={btPrefix} onValueChange={setBtPrefix}>
                    <SelectTrigger className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['BOLSAS', 'TERMOFORMADO'].map((prefix) => (
                        <SelectItem key={prefix} value={prefix}>
                          {prefix}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Tipo
                  </Label>
                  <Select value={btTipo} onValueChange={setBtTipo}>
                    <SelectTrigger className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['AL VACIO', 'TERMOENCOGIBLES', 'PARA BULTOS', 'CON ASAS', 'PARA CESTAS'].map(
                        (tipo) => (
                          <SelectItem key={tipo} value={tipo}>
                            {tipo}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Medida
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Ej: 20X30 o 5"
                      value={btMedidaValor}
                      onChange={(e) => setBtMedidaValor(e.target.value.toUpperCase().replace(/\*/g, 'X'))}
                      className="bg-white border-slate-200 rounded-xl h-10 flex-1 focus:ring-procarni-primary/20"
                    />
                    <Select value={btMedidaUnidad} onValueChange={setBtMedidaUnidad}>
                      <SelectTrigger className="bg-white border-slate-200 rounded-xl h-10 w-24 focus:ring-procarni-primary/20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {['CM', 'IN', 'KG'].map((unidad) => (
                          <SelectItem key={unidad} value={unidad}>
                            {unidad}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Color / Fondo
                  </Label>
                  <Input
                    placeholder="Ej: TRANSPARENTE, BLANCO..."
                    value={btColor}
                    onChange={(e) => setBtColor(e.target.value)}
                    className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Micras (UM)
                  </Label>
                  <Input
                    placeholder="Ej: 70"
                    value={btMicra}
                    onChange={(e) => setBtMicra(e.target.value)}
                    className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20"
                  />
                </div>

                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Uso (Receta/Aplicación)
                  </Label>
                  <Input
                    placeholder="Ej: TOCINETA, REBANADOS..."
                    value={btUso}
                    onChange={(e) => setBtUso(e.target.value)}
                    className="bg-white border-slate-200 rounded-xl h-10 focus:ring-procarni-primary/20"
                  />
                </div>

                <div className="space-y-1.5 col-span-2">
                  <Label className="text-[9px] uppercase tracking-wider font-semibold text-gray-500">
                    Variación (Selección Múltiple)
                  </Label>
                  <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-white border border-slate-200 rounded-xl">
                    {['ALTA BARRERA', 'GRIP AND TEAR', 'RESPIRABLE S/BARRERA', 'TIMBRADA'].map((v) => {
                      const checked = btVariaciones.includes(v);
                      return (
                        <label
                          key={v}
                          className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none min-h-[28px]"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(isChecked) => {
                              if (isChecked) {
                                setBtVariaciones([...btVariaciones, v]);
                              } else {
                                setBtVariaciones(btVariaciones.filter((item) => item !== v));
                              }
                            }}
                          />
                          {v}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label
                htmlFor="materialName"
                className="text-[10px] uppercase tracking-wider font-semibold text-gray-500"
              >
                Nombre del Material *
              </Label>
              <Input
                id="materialName"
                placeholder="Ej: Pollo entero, Carne molida..."
                value={materialName}
                onChange={(e) => setMaterialName(e.target.value)}
                className="bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Grupo / Ítem Oro Padre
            </Label>

            {isMasterLocal ? (
              <div className="flex items-center justify-between p-3 bg-amber-50/50 border border-amber-200/50 rounded-xl">
                <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                  ⭐ Este ítem es un Ítem Oro Principal (Cabecera de Grupo)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-8 text-[10px] uppercase font-bold text-procarni-primary hover:bg-red-50"
                  onClick={() => {
                    setIsMasterLocal(false);
                    setSelectedParentId('');
                    setSelectedParentName('');
                    setShowSearch(false);
                  }}
                >
                  Cambiar
                </Button>
              </div>
            ) : selectedParentId ? (
              <div className="flex items-center justify-between p-3 bg-blue-50/50 border border-blue-200/50 rounded-xl">
                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] uppercase tracking-widest text-blue-600 font-bold">
                    Variación Agrupada bajo
                  </span>
                  <span className="text-xs font-bold text-slate-800 truncate max-w-[200px]">
                    {selectedParentName}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-8 text-[10px] uppercase font-bold text-procarni-primary hover:bg-red-50 shrink-0"
                  onClick={() => {
                    setSelectedParentId('');
                    setSelectedParentName('');
                    setShowSearch(true);
                  }}
                >
                  Cambiar
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {!showSearch ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        className="w-full bg-slate-50 hover:bg-slate-100 text-procarni-dark font-bold text-xs h-11 rounded-xl border border-slate-200 active:scale-95 transition-all flex items-center justify-between"
                      >
                        <span>Configurar Grupo / Ítem Oro</span>
                        <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="start"
                      className="w-64 rounded-xl shadow-xl border-slate-100 bg-white"
                    >
                      <DropdownMenuItem
                        onClick={() => {
                          setIsMasterLocal(true);
                          setShowSearch(false);
                        }}
                        className="font-bold text-xs py-3 cursor-pointer"
                      >
                        Hacer Ítem Oro Principal (Cabecera de Grupo)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setIsMasterLocal(false);
                          setShowSearch(true);
                        }}
                        className="font-bold text-xs py-3 cursor-pointer"
                      >
                        Asociar a un Grupo / Ítem Oro Existente
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <div className="space-y-2">
                    <SmartSearch
                      placeholder="Buscar Grupo / Ítem Oro Padre..."
                      displayValue={selectedParentName}
                      selectedId={selectedParentId}
                      onSelect={(item) => {
                        setSelectedParentId(item.id);
                        setSelectedParentName(item.name.split(' - ')[0]);
                      }}
                      fetchFunction={fetchMasterMaterials}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-[10px] text-gray-400 font-bold uppercase tracking-wider h-8 px-1 hover:bg-transparent hover:text-procarni-primary"
                      onClick={() => {
                        setShowSearch(false);
                        setSelectedParentId('');
                        setSelectedParentName('');
                      }}
                    >
                      Cancelar búsqueda
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="nameProvided"
              className="text-[10px] uppercase tracking-wider font-semibold text-gray-500"
            >
              Variación de nombres (Separados por coma)
            </Label>
            <Input
              id="nameProvided"
              placeholder="Ej: Pechuga Deshuesada, Pollo entero, Suprema"
              value={nameProvided}
              onChange={(e) => setNameProvided(e.target.value)}
              className="bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20"
            />
          </div>

          {(specialStructure === 'TRIPAS' || specialStructure === 'BOLSAS_TERMO') &&
          selectedCategory === 'EMPAQUE' ? (
            <div className="space-y-1.5">
              <Label
                htmlFor="brand"
                className="text-[10px] uppercase tracking-wider font-semibold text-gray-500"
              >
                Marca (Opcional)
              </Label>
              <Input
                id="brand"
                placeholder="Ej: Procarni, Polar..."
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="color"
                  className="text-[10px] uppercase tracking-wider font-semibold text-gray-500"
                >
                  Color (Opcional)
                </Label>
                <Input
                  id="color"
                  placeholder="Ej: Blanco, Rojo..."
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="brand"
                  className="text-[10px] uppercase tracking-wider font-semibold text-gray-500"
                >
                  Marca (Opcional)
                </Label>
                <Input
                  id="brand"
                  placeholder="Ej: Procarni, Polar..."
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20"
                />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Categoría de Material
            </Label>
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
              disabled={isLoadingCategories}
            >
              <SelectTrigger className="w-full bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20">
                <SelectValue placeholder="Seleccione Categoría" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.name}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Unidad de Medida
            </Label>
            <Select value={selectedUnitId} onValueChange={setSelectedUnitId}>
              <SelectTrigger className="w-full bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20">
                <SelectValue placeholder="Seleccione Unidad" />
              </SelectTrigger>
              <SelectContent>
                {filteredUnits.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50/70 rounded-2xl border border-slate-100 mt-2">
            <div className="space-y-0.5">
              <p className="font-bold text-sm text-procarni-dark">Estado Activo</p>
              <p className="text-[10px] text-gray-400">Activar o archivar el ítem del catálogo general</p>
            </div>
            <Switch
              checked={isActive}
              onCheckedChange={setIsActive}
              aria-label="Estado activo del material"
              className="data-[state=checked]:bg-procarni-primary"
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50/70 rounded-2xl border border-slate-100">
            <div className="space-y-0.5">
              <p className="font-bold text-sm text-procarni-dark">Exento de IVA</p>
              <p className="text-[10px] text-gray-400">Aplica tasa 0% en cálculos de cotización/compra</p>
            </div>
            <Switch
              checked={isExempt}
              onCheckedChange={setIsExempt}
              disabled={selectedCategory === 'FRESCA'}
              aria-label="Material exento de IVA"
              className="data-[state=checked]:bg-procarni-primary"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
