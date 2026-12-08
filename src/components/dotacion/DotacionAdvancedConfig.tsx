import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Building2,
  UtensilsCrossed,
  Trees,
  ShoppingCart,
  Save,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  FileText,
  Coffee,
  ShieldCheck,
  Package,
} from 'lucide-react';
import {
  ComedorConfig,
  FincaConfig,
  ProductPresentationConfig,
  PurchaseMode,
} from '@/types/dotacion';
import { ConfigActiveSection } from '@/hooks/useDotacionQuincenal';

interface DotacionAdvancedConfigProps {
  showAdvancedParams: boolean;
  setShowAdvancedParams: (val: boolean) => void;
  hasParamsChanges: boolean;
  setHasParamsChanges: (val: boolean) => void;
  configActiveSection: ConfigActiveSection;
  setConfigActiveSection: (val: ConfigActiveSection) => void;
  onResetToSavedParameters: () => void;
  onSaveOperationalParameters: () => void;
  finca: FincaConfig;
  setFinca: (val: FincaConfig) => void;
  comedor: ComedorConfig;
  setComedor: (val: ComedorConfig) => void;
  papelUsoDiarioBultos: number;
  setPapelUsoDiarioBultos: (val: number) => void;
  azucarUsoMesBultos: number;
  setAzucarUsoMesBultos: (val: number) => void;
  presentations: ProductPresentationConfig;
  setPresentations: (val: ProductPresentationConfig) => void;
  globalPurchaseMode: PurchaseMode;
  setGlobalPurchaseMode: (val: PurchaseMode) => void;
  surplusTolerancePercent: number;
  setSurplusTolerancePercent: (val: number) => void;
  arrozMaxSurplusKg: number;
  setArrozMaxSurplusKg: (val: number) => void;
  contingencyCombosPC: number;
  setContingencyCombosPC: (val: number) => void;
  contingencyCombosMA: number;
  setContingencyCombosMA: (val: number) => void;
  employeesPC: number;
  employeesMA: number;
}

export const DotacionAdvancedConfig: React.FC<DotacionAdvancedConfigProps> = ({
  showAdvancedParams,
  setShowAdvancedParams,
  hasParamsChanges,
  setHasParamsChanges,
  configActiveSection,
  setConfigActiveSection,
  onResetToSavedParameters,
  onSaveOperationalParameters,
  finca,
  setFinca,
  comedor,
  setComedor,
  papelUsoDiarioBultos,
  setPapelUsoDiarioBultos,
  azucarUsoMesBultos,
  setAzucarUsoMesBultos,
  presentations,
  setPresentations,
  globalPurchaseMode,
  setGlobalPurchaseMode,
  surplusTolerancePercent,
  setSurplusTolerancePercent,
  arrozMaxSurplusKg,
  setArrozMaxSurplusKg,
  contingencyCombosPC,
  setContingencyCombosPC,
  contingencyCombosMA,
  setContingencyCombosMA,
  employeesPC,
  employeesMA,
}) => {
  const curHarinaKg =
    typeof finca.kgHarina === 'number'
      ? finca.kgHarina
      : finca.bultosHarina
        ? Math.round(finca.bultosHarina * presentations.harinaUnitsPerPackage)
        : 12;
  const curArrozKg =
    typeof finca.kgArroz === 'number'
      ? finca.kgArroz
      : typeof finca.bultosArroz === 'number'
        ? Math.round(finca.bultosArroz * presentations.arrozUnitsPerPackage)
        : 12;
  const curAzucarKg = typeof finca.kgAzucar === 'number' ? finca.kgAzucar : 3;

  const totalEmp = employeesPC + employeesMA;
  const pctPC = totalEmp > 0 ? Math.round((employeesPC / totalEmp) * 100) : 50;
  const pctMA = totalEmp > 0 ? Math.round((employeesMA / totalEmp) * 100) : 50;

  return (
    <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowAdvancedParams(!showAdvancedParams)}
          aria-expanded={showAdvancedParams}
          className="flex-1 flex items-center justify-between text-left text-xs font-bold text-slate-700 hover:text-procarni-dark min-h-[36px]"
        >
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-procarni-blue" aria-hidden="true" />
            <span>Configuración de Adiciones Fijas y Normas Operativas</span>
            {hasParamsChanges && (
              <Badge
                variant="outline"
                className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-semibold py-0"
              >
                Modificado
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <span>{showAdvancedParams ? 'Ocultar' : 'Ajustar parámetros'}</span>
            {showAdvancedParams ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
        </button>

        {showAdvancedParams && (
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {hasParamsChanges && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetToSavedParameters}
                className="h-8 text-xs text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                Descartar
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={onSaveOperationalParameters}
              className="h-8 text-xs bg-procarni-secondary hover:bg-emerald-700 text-white font-semibold shadow-xs"
              title="Guardar estos valores como la configuración predeterminada permanente para futuros cálculos"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              Guardar como Predeterminados
            </Button>
          </div>
        )}
      </div>

      {showAdvancedParams && (
        <div className="mt-4 pt-4 border-t border-slate-200 space-y-4 animate-in fade-in duration-200">
          {/* Selector de Sección Rápida */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 mr-1 shrink-0">Sección:</span>
            <button
              type="button"
              onClick={() => setConfigActiveSection('todas')}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all shrink-0 ${
                configActiveSection === 'todas'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Ver Todas
            </button>
            <button
              type="button"
              onClick={() => setConfigActiveSection('finca')}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 shrink-0 ${
                configActiveSection === 'finca'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200'
              }`}
            >
              <Trees className="w-3.5 h-3.5" aria-hidden="true" />
              <span>1. Finca</span>
            </button>
            <button
              type="button"
              onClick={() => setConfigActiveSection('planta')}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 shrink-0 ${
                configActiveSection === 'planta'
                  ? 'bg-procarni-blue text-white shadow-xs'
                  : 'bg-white text-procarni-blue hover:bg-blue-50 border border-blue-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>2. Planta y Comedor</span>
            </button>
            <button
              type="button"
              onClick={() => setConfigActiveSection('normas')}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 shrink-0 ${
                configActiveSection === 'normas'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'bg-white text-amber-800 hover:bg-amber-50 border border-amber-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>3. Normas y Límites</span>
            </button>
            <button
              type="button"
              onClick={() => setConfigActiveSection('contingencia')}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 shrink-0 ${
                configActiveSection === 'contingencia'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'bg-white text-purple-800 hover:bg-purple-50 border border-purple-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>4. Colchón Contingencia</span>
            </button>
          </div>

          {/* SECCIÓN 1: CANTIDADES DE LA FINCA */}
          {(configActiveSection === 'todas' || configActiveSection === 'finca') && (
            <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/20 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-100 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <Trees className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      1. Cantidades Asignadas a la Finca
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Dotación fija quincenal de campo: <strong>3 KG AZÚCAR</strong>, <strong>12 KG HARINA PAN</strong> y{' '}
                      <strong>12 KG ARROZ</strong> (reparto 50% PC / 50% MA).
                    </p>
                  </div>
                </div>
                <Badge className="bg-procarni-secondary text-white font-mono text-xs font-bold shrink-0 self-start sm:self-auto">
                  Total Finca: {curHarinaKg + curArrozKg + curAzucarKg} kg
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Azúcar Konfit Finca */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">Azúcar (Finca)</span>
                      <Badge variant="outline" className="text-[10px] text-amber-800 bg-amber-50 border-amber-200 font-bold">
                        3 KG FIJO
                      </Badge>
                    </div>
                    <Label htmlFor="finca-azucar" className="text-[10px] text-slate-500 font-semibold uppercase">
                      Kilos por Quincena
                    </Label>
                    <Input
                      id="finca-azucar"
                      onWheel={(e) => e.currentTarget.blur()}
                      type="number"
                      min={0}
                      step="1"
                      value={curAzucarKg === 0 ? '' : curAzucarKg}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : parseFloat(e.target.value) || 0;
                        setFinca({ ...finca, kgAzucar: val });
                        setHasParamsChanges(true);
                      }}
                      className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                    />
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Equivalente:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {(curAzucarKg / presentations.azucarUnitsPerPackage).toFixed(2)} bto{' '}
                        <span className="text-slate-400 font-normal">({presentations.azucarUnitsPerPackage} kg/bto)</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Reparto 50/50:</span>
                      <span className="font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        PC: {(curAzucarKg * 0.5).toFixed(1)} kg · MA: {(curAzucarKg * 0.5).toFixed(1)} kg
                      </span>
                    </div>
                  </div>
                </div>

                {/* Harina PAN Finca */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">Harina PAN (Finca)</span>
                      <Badge variant="outline" className="text-[10px] text-emerald-700 bg-emerald-50 border-emerald-200 font-bold">
                        12 KG FIJO
                      </Badge>
                    </div>
                    <Label htmlFor="finca-harina" className="text-[10px] text-slate-500 font-semibold uppercase">
                      Kilos por Quincena
                    </Label>
                    <Input
                      id="finca-harina"
                      onWheel={(e) => e.currentTarget.blur()}
                      type="number"
                      min={0}
                      step="1"
                      value={curHarinaKg === 0 ? '' : curHarinaKg}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : parseFloat(e.target.value) || 0;
                        const bto = Number((val / presentations.harinaUnitsPerPackage).toFixed(2));
                        setFinca({ ...finca, kgHarina: val, bultosHarina: bto });
                        setHasParamsChanges(true);
                      }}
                      className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                    />
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Equivalente:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {curHarinaKg} und/kg{' '}
                        <span className="text-slate-400 font-normal">
                          ({(curHarinaKg / presentations.harinaUnitsPerPackage).toFixed(2)} bto)
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Reparto 50/50:</span>
                      <span className="font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        PC: {curHarinaKg * 0.5} kg · MA: {curHarinaKg * 0.5} kg
                      </span>
                    </div>
                  </div>
                </div>

                {/* Arroz Mary Finca */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">Arroz Mary Superior (Finca)</span>
                      <Badge variant="outline" className="text-[10px] text-emerald-700 bg-emerald-50 border-emerald-200 font-bold">
                        12 KG FIJO
                      </Badge>
                    </div>
                    <Label htmlFor="finca-arroz" className="text-[10px] text-slate-500 font-semibold uppercase">
                      Kilos por Quincena
                    </Label>
                    <Input
                      id="finca-arroz"
                      onWheel={(e) => e.currentTarget.blur()}
                      type="number"
                      min={0}
                      step="1"
                      value={curArrozKg === 0 ? '' : curArrozKg}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : parseFloat(e.target.value) || 0;
                        const bto = Number((val / presentations.arrozUnitsPerPackage).toFixed(2));
                        setFinca({ ...finca, kgArroz: val, bultosArroz: bto });
                        setHasParamsChanges(true);
                      }}
                      className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                    />
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Equivalente:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {curArrozKg} kg{' '}
                        <span className="text-slate-400 font-normal">
                          ({(curArrozKg / presentations.arrozUnitsPerPackage).toFixed(2)} bto = medio bulto)
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Reparto 50/50:</span>
                      <span className="font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        PC: {curArrozKg * 0.5} kg · MA: {curArrozKg * 0.5} kg
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECCIÓN 2: USO EN PLANTA Y COMEDOR */}
          {(configActiveSection === 'todas' || configActiveSection === 'planta') && (
            <div className="rounded-xl border border-blue-200/90 bg-blue-50/20 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 text-procarni-blue flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      2. Uso en Planta y Comedor de Trabajadores
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Consumo diario de almuerzos en comedor, insumos higiénicos de planta/baños y servicio de cafetería.
                    </p>
                  </div>
                </div>
                <Badge className="bg-procarni-blue text-white font-mono text-xs font-bold shrink-0 self-start sm:self-auto">
                  Comedor + Planta + Cafetería
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Comedor Arroz */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <UtensilsCrossed className="w-4 h-4 text-amber-600" aria-hidden="true" />
                        <span className="text-xs font-bold text-slate-800">Comedor (Arroz Mary)</span>
                      </div>
                      <Badge variant="outline" className="text-[10px] text-amber-700 bg-amber-50 border-amber-200">
                        50% PC / 50% MA
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <Label htmlFor="comedor-kg" className="text-[10px] text-slate-500 font-semibold uppercase h-6 flex items-end">
                          Consumo (kg/día)
                        </Label>
                        <Input
                          id="comedor-kg"
                          onWheel={(e) => e.currentTarget.blur()}
                          type="number"
                          min={0}
                          value={comedor.kgPerDay === 0 ? '' : comedor.kgPerDay}
                          placeholder="0"
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const newKgPerDay = e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0;
                            setComedor({ ...comedor, kgPerDay: newKgPerDay });
                            setArrozMaxSurplusKg(newKgPerDay);
                            setHasParamsChanges(true);
                          }}
                          className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                        />
                      </div>
                      <div>
                        <Label htmlFor="comedor-days" className="text-[10px] text-slate-500 font-semibold uppercase h-6 flex items-end">
                          Días Quincena
                        </Label>
                        <Input
                          id="comedor-days"
                          onWheel={(e) => e.currentTarget.blur()}
                          type="number"
                          min={0}
                          value={comedor.days === 0 ? '' : comedor.days}
                          placeholder="0"
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            setComedor({ ...comedor, days: e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0 });
                            setHasParamsChanges(true);
                          }}
                          className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Requerimiento:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {comedor.kgPerDay * comedor.days} kg{' '}
                        <span className="text-slate-400 font-normal">
                          ({((comedor.kgPerDay * comedor.days) / presentations.arrozUnitsPerPackage).toFixed(2)} bto)
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Redondeo Compra:</span>
                      <span className="font-mono font-bold text-procarni-secondary bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        {Math.ceil((comedor.kgPerDay * comedor.days) / presentations.arrozUnitsPerPackage)} bultos (
                        {Math.ceil((comedor.kgPerDay * comedor.days) / presentations.arrozUnitsPerPackage) *
                          presentations.arrozUnitsPerPackage}{' '}
                        kg)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Uso Interno Planta Papel */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-sky-600" aria-hidden="true" />
                        <span className="text-xs font-bold text-slate-800">Uso Planta y Baños (Papel)</span>
                      </div>
                      <Badge variant="outline" className="text-[10px] text-sky-700 bg-sky-50 border-sky-200">
                        {presentations.papelUnitsPerPackage} rollos/bto
                      </Badge>
                    </div>
                    <Label htmlFor="planta-papel" className="text-[10px] text-slate-500 font-semibold uppercase">
                      Excedente Quincenal (Bultos)
                    </Label>
                    <Input
                      id="planta-papel"
                      onWheel={(e) => e.currentTarget.blur()}
                      type="number"
                      min={0}
                      step="any"
                      value={papelUsoDiarioBultos === 0 ? '' : papelUsoDiarioBultos}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const v = e.target.value;
                        setPapelUsoDiarioBultos(v === '' ? 0 : parseFloat(v) || 0);
                        setHasParamsChanges(true);
                      }}
                      className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                    />
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Equivalente:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {papelUsoDiarioBultos * presentations.papelUnitsPerPackage} rollos
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Reparto equitativo:</span>
                      <span className="font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        Proporcional a nómina ({pctPC}% PC / {pctMA}% MA)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Uso Cafetería Azúcar */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs sm:col-span-2 lg:col-span-1">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Coffee className="w-4 h-4 text-amber-700" aria-hidden="true" />
                        <span className="text-xs font-bold text-slate-800">Cafetería y Planta (Azúcar)</span>
                      </div>
                      <Badge variant="outline" className="text-[10px] text-amber-800 bg-amber-50 border-amber-200">
                        {presentations.azucarUnitsPerPackage} kg/bto
                      </Badge>
                    </div>
                    <Label htmlFor="planta-azucar" className="text-[10px] text-slate-500 font-semibold uppercase">
                      Excedente Quincenal (Bultos)
                    </Label>
                    <Input
                      id="planta-azucar"
                      onWheel={(e) => e.currentTarget.blur()}
                      type="number"
                      step="any"
                      min={0}
                      value={azucarUsoMesBultos === 0 ? '' : azucarUsoMesBultos}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const v = e.target.value;
                        setAzucarUsoMesBultos(v === '' ? 0 : parseFloat(v) || 0);
                        setHasParamsChanges(true);
                      }}
                      className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                    />
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Equivalente:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {Math.round(azucarUsoMesBultos * presentations.azucarUnitsPerPackage)} kg ({azucarUsoMesBultos} bto)
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Reparto equitativo:</span>
                      <span className="font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        Proporcional a nómina ({pctPC}% PC / {pctMA}% MA)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECCIÓN 3: NORMAS Y LÍMITES */}
          {(configActiveSection === 'todas' || configActiveSection === 'normas') && (
            <div className="rounded-xl border border-slate-300 bg-slate-100/40 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-800 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      3. Normas, Límites y Reglas de Compra
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Parámetros para determinar cuándo redondear al bulto completo, cuándo fraccionar en unidades sueltas y
                      presentaciones de fábrica.
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="border-slate-300 text-slate-700 bg-white font-mono text-xs font-bold shrink-0 self-start sm:self-auto"
                >
                  Políticas de Abastecimiento
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Tolerancia de Sobrante */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                      <span className="text-xs font-bold text-slate-800">Tolerancia de Sobrante en Bulto</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <Label htmlFor="tol-arroz" className="text-[10px] text-slate-500 font-semibold uppercase block truncate">
                          Arroz (Día Comedor)
                        </Label>
                        <div className="flex items-center gap-1 mt-1">
                          <Input
                            id="tol-arroz"
                            onWheel={(e) => e.currentTarget.blur()}
                            type="number"
                            min={0}
                            max={24}
                            value={arrozMaxSurplusKg === 0 ? '' : arrozMaxSurplusKg}
                            placeholder="0"
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              setArrozMaxSurplusKg(Math.max(0, parseInt(e.target.value, 10) || 0));
                              setHasParamsChanges(true);
                            }}
                            className="h-8 font-mono text-xs text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                          />
                          <span className="text-[11px] font-bold text-slate-600">kg</span>
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="tol-otros" className="text-[10px] text-slate-500 font-semibold uppercase block truncate">
                          Otros Insumos (%)
                        </Label>
                        <div className="flex items-center gap-1 mt-1">
                          <Input
                            id="tol-otros"
                            onWheel={(e) => e.currentTarget.blur()}
                            type="number"
                            min={0}
                            max={100}
                            value={surplusTolerancePercent === 0 ? '' : surplusTolerancePercent}
                            placeholder="0"
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              setSurplusTolerancePercent(Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)));
                              setHasParamsChanges(true);
                            }}
                            className="h-8 font-mono text-xs text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                          />
                          <span className="text-[11px] font-bold text-slate-600">%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                    <div className="text-slate-500 text-[10px]">Límites de tolerancia activos:</div>
                    <div className="font-mono text-[10px] text-slate-700 font-medium">
                      Arroz: ≤{arrozMaxSurplusKg} kg · Harina: ≤
                      {Math.floor((presentations.harinaUnitsPerPackage * surplusTolerancePercent) / 100)} kg · Papel: ≤
                      {Math.floor((presentations.papelUnitsPerPackage * surplusTolerancePercent) / 100)} rollos · Jabón: ≤
                      {Math.floor((presentations.jabonUnitsPerPackage * surplusTolerancePercent) / 100)} barras
                    </div>
                  </div>
                </div>

                {/* Modalidad de Compra Predeterminada */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <ShoppingCart className="w-4 h-4 text-procarni-blue" aria-hidden="true" />
                      <span className="text-xs font-bold text-slate-800">Modalidad de Compra Base</span>
                    </div>
                    <Label className="text-[10px] text-slate-500 font-semibold uppercase">
                      Criterio de Redondeo para Órdenes
                    </Label>
                    <Select
                      value={globalPurchaseMode}
                      onValueChange={(val: PurchaseMode) => {
                        setGlobalPurchaseMode(val);
                        setHasParamsChanges(true);
                      }}
                    >
                      <SelectTrigger aria-label="Modalidad de Compra Base" className="h-8 text-xs font-semibold mt-1">
                        <SelectValue placeholder="Seleccionar modalidad" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mixto" className="text-xs font-medium">
                          Modalidad Mixta (Bultos + Unidades Sueltas)
                        </SelectItem>
                        <SelectItem value="bultos" className="text-xs font-medium">
                          Bultos Completos Cerrados (Sin Sueltos)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600 leading-tight">
                    {globalPurchaseMode === 'mixto' ? (
                      <span>
                        En <strong>Modalidad Mixta</strong>, si el sobrante supera la tolerancia se pide el bulto cerrado más
                        los kilos o unidades sueltas exactas para optimizar costos.
                      </span>
                    ) : (
                      <span>
                        En <strong>Bultos Completos</strong>, todo requerimiento fraccionado se redondea hacia arriba al bulto
                        cerrado más cercano.
                      </span>
                    )}
                  </div>
                </div>

                {/* Presentaciones de Empaque */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs sm:col-span-2 lg:col-span-1">
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <Package className="w-4 h-4 text-procarni-primary" aria-hidden="true" />
                      <span className="text-xs font-bold text-slate-800">Presentación de Empaque (und/bto)</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                      {(
                        [
                          { label: 'Harina', key: 'harinaUnitsPerPackage' },
                          { label: 'Arroz', key: 'arrozUnitsPerPackage' },
                          { label: 'Azúcar', key: 'azucarUnitsPerPackage' },
                          { label: 'Papel', key: 'papelUnitsPerPackage' },
                          { label: 'Jabón', key: 'jabonUnitsPerPackage' },
                        ] as const
                      ).map((pres) => (
                        <div key={pres.key}>
                          <Label htmlFor={`pres-${pres.key}`} className="text-[9px] text-slate-400 font-bold block uppercase">
                            {pres.label}
                          </Label>
                          <Input
                            id={`pres-${pres.key}`}
                            onWheel={(e) => e.currentTarget.blur()}
                            type="number"
                            min={1}
                            value={presentations[pres.key] === 0 ? '' : presentations[pres.key]}
                            placeholder="0"
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              setPresentations({
                                ...presentations,
                                [pres.key]: parseInt(e.target.value, 10) || 0,
                              });
                              setHasParamsChanges(true);
                            }}
                            className="h-7 text-center font-mono text-xs px-1 mt-1 font-bold placeholder:text-slate-300"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                    Capacidad estándar por bulto según especificación de proveedores mayoristas.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECCIÓN 4: COLCHÓN DE CONTINGENCIA DE NÓMINA */}
          {(configActiveSection === 'todas' || configActiveSection === 'contingencia') && (
            <div className="rounded-xl border border-purple-200/90 bg-purple-50/20 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-100 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      4. Colchón de Contingencia de Nómina (+N Combos de Reserva)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Reserva preventiva de combos completos para absorber variaciones o contrataciones de última hora sin mermar
                      los insumos del almacén.
                    </p>
                  </div>
                </div>
                <Badge className="bg-purple-700 text-white font-mono text-xs font-bold shrink-0 self-start sm:self-auto">
                  Colchón Total: +{contingencyCombosPC + contingencyCombosMA} combos
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Contingencia PC */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">Contingencia PC</span>
                      <Badge variant="outline" className="text-[10px] text-procarni-blue bg-blue-50 border-blue-200 font-bold">
                        Productos Cárnicos
                      </Badge>
                    </div>
                    <Label htmlFor="cont-pc" className="text-[10px] text-slate-500 font-semibold uppercase">
                      Combos de Reserva
                    </Label>
                    <Input
                      id="cont-pc"
                      onWheel={(e) => e.currentTarget.blur()}
                      type="number"
                      min={0}
                      step="1"
                      value={contingencyCombosPC === 0 ? '' : contingencyCombosPC}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        setContingencyCombosPC(Math.max(0, parseInt(e.target.value, 10) || 0));
                        setHasParamsChanges(true);
                      }}
                      className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                    />
                  </div>
                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                    <span>Nómina base: {employeesPC}</span>
                    <span className="font-mono font-bold text-procarni-blue">Total: {employeesPC + contingencyCombosPC} combos</span>
                  </div>
                </div>

                {/* Contingencia MA */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">Contingencia MA</span>
                      <Badge
                        variant="outline"
                        className="text-[10px] text-emerald-800 bg-emerald-50 border-emerald-200 font-bold"
                      >
                        Montano Antilia
                      </Badge>
                    </div>
                    <Label htmlFor="cont-ma" className="text-[10px] text-slate-500 font-semibold uppercase">
                      Combos de Reserva
                    </Label>
                    <Input
                      id="cont-ma"
                      onWheel={(e) => e.currentTarget.blur()}
                      type="number"
                      min={0}
                      step="1"
                      value={contingencyCombosMA === 0 ? '' : contingencyCombosMA}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        setContingencyCombosMA(Math.max(0, parseInt(e.target.value, 10) || 0));
                        setHasParamsChanges(true);
                      }}
                      className="h-8 font-mono text-xs mt-1 text-slate-800 font-bold focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                    />
                  </div>
                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                    <span>Nómina base: {employeesMA}</span>
                    <span className="font-mono font-bold text-procarni-secondary">
                      Total: {employeesMA + contingencyCombosMA} combos
                    </span>
                  </div>
                </div>

                {/* Resumen Total Colchón */}
                <div className="bg-purple-50/50 p-3.5 rounded-xl border border-purple-200/70 flex flex-col justify-between text-xs sm:col-span-1">
                  <div>
                    <div className="flex items-center gap-1.5 mb-2 font-bold text-purple-950">
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-700" aria-hidden="true" />
                      <span>Reserva Operativa</span>
                    </div>
                    <p className="text-[11px] text-purple-900/80 leading-relaxed">
                      Los insumos para estos <strong>{contingencyCombosPC + contingencyCombosMA} combos</strong> se sumarán a la
                      Orden de Compra automáticamente según la receta quincenal.
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-purple-200/50 flex items-center justify-between font-mono font-bold text-xs text-purple-950">
                    <span>Total con Reserva:</span>
                    <span>{employeesPC + employeesMA + contingencyCombosPC + contingencyCombosMA} combos</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
