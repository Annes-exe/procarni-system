import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Users, Calendar, Package } from 'lucide-react';
import {
  QuincenaTipo,
  ConsolidatedWarehouseStock,
  ProductPresentationConfig,
  DotacionCalculationResult,
} from '@/types/dotacion';

interface DotacionInputsBentoProps {
  quincena: QuincenaTipo;
  employeesPC: number;
  employeesMA: number;
  setEmployeesPC: (val: number) => void;
  setEmployeesMA: (val: number) => void;
  calculationDate: string;
  setCalculationDate: (val: string) => void;
  targetQuincenaDate: string;
  targetQuincenaDateOverride: string | null;
  setTargetQuincenaDateOverride: (val: string | null) => void;
  manualDaysOverride: number | null;
  setManualDaysOverride: (val: number | null) => void;
  autoCalculatedDays: number;
  daysUntilQuincena: number;
  stock: ConsolidatedWarehouseStock;
  updateStock: (key: keyof ConsolidatedWarehouseStock, field: 'bultos' | 'looseUnits', value: number) => void;
  presentations: ProductPresentationConfig;
  result: DotacionCalculationResult;
}

interface StockItemConfig {
  key: keyof ConsolidatedWarehouseStock;
  label: string;
  desktopLabel: string;
  unitsPerPackage: number;
  looseLabelMobile: string;
  unitSuffix: string;
  disabled?: boolean;
  subtitle?: string;
}

export const DotacionInputsBento: React.FC<DotacionInputsBentoProps> = ({
  quincena,
  employeesPC,
  employeesMA,
  setEmployeesPC,
  setEmployeesMA,
  calculationDate,
  setCalculationDate,
  targetQuincenaDate,
  targetQuincenaDateOverride,
  setTargetQuincenaDateOverride,
  manualDaysOverride,
  setManualDaysOverride,
  autoCalculatedDays,
  daysUntilQuincena,
  stock,
  updateStock,
  presentations,
  result,
}) => {
  const tp = result.transitionProjection;
  const hasTransitionDays = Boolean(tp && tp.daysRemaining > 0);

  const stockItems: StockItemConfig[] = [
    {
      key: 'harina',
      label: 'Harina Pan',
      desktopLabel: 'Harina Pan',
      unitsPerPackage: presentations.harinaUnitsPerPackage,
      looseLabelMobile: 'Kg Sueltos',
      unitSuffix: 'kg',
    },
    {
      key: 'arroz',
      label: 'Arroz Mary Superior',
      desktopLabel: 'Arroz Mary Superior',
      unitsPerPackage: presentations.arrozUnitsPerPackage,
      looseLabelMobile: 'Kg Sueltos',
      unitSuffix: 'kg',
    },
    {
      key: 'azucar',
      label: 'Azúcar Konfit',
      desktopLabel: 'Azúcar Konfit',
      unitsPerPackage: presentations.azucarUnitsPerPackage,
      looseLabelMobile: 'Kg Sueltos',
      unitSuffix: 'kg',
    },
    {
      key: 'papel',
      label: 'Papel Higiénico Caricia',
      desktopLabel: 'Papel Higiénico Caricia Individual',
      unitsPerPackage: presentations.papelUnitsPerPackage,
      looseLabelMobile: 'Rollos Sueltos',
      unitSuffix: 'rollos',
    },
    {
      key: 'jabon',
      label: 'Jabón Azul Las Llaves',
      desktopLabel: 'Jabón Azul Las Llaves',
      unitsPerPackage: presentations.jabonUnitsPerPackage,
      looseLabelMobile: 'Barras Sueltas',
      unitSuffix: 'barras',
      disabled: quincena === 'primera',
      subtitle: quincena === 'primera' ? 'Exclusivo 2.ª Quincena' : undefined,
    },
  ];

  const getTransitionInfo = (key: keyof ConsolidatedWarehouseStock) => {
    if (!tp || tp.daysRemaining <= 0) return null;
    if (key === 'arroz') {
      return {
        dailyText: `${tp.daysRemaining}d @ ${tp.arrozDailyRateKg}k/d`,
        consumedText: `-${tp.arrozIntermediateConsumptionKg} kg`,
        projectedText: `${tp.arrozProjectedBultos} b + ${tp.arrozProjectedLooseKg} kg (${tp.arrozProjectedStockKg} kg)`,
        isDeficit: tp.isRiceDeficit,
        deficitText: `Déficit: faltan ${tp.riceDeficitKg} kg`,
      };
    }
    if (key === 'azucar') {
      return {
        dailyText: `${tp.daysRemaining}d @ ${tp.azucarDailyRateKg}k/d`,
        consumedText: `-${tp.azucarIntermediateConsumptionKg} kg`,
        projectedText: `${tp.azucarProjectedBultos} b + ${tp.azucarProjectedLooseKg} kg (${tp.azucarProjectedStockKg} kg)`,
        isDeficit: tp.isAzucarDeficit,
        deficitText: `Déficit: faltan ${tp.azucarDeficitKg} kg`,
      };
    }
    if (key === 'papel') {
      return {
        dailyText: `${tp.daysRemaining}d @ ${tp.papelDailyRateRollos}u/d`,
        consumedText: `-${tp.papelIntermediateConsumptionRollos} rollos`,
        projectedText: `${tp.papelProjectedBultos} b + ${tp.papelProjectedLooseRollos} rollos (${tp.papelProjectedStockRollos} rollos)`,
        isDeficit: tp.isPapelDeficit,
        deficitText: `Déficit: faltan ${tp.papelDeficitRollos} rollos`,
      };
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-6 min-w-0">
      {/* BENTO ITEM 1: COLABORADORES POR EMPRESA (4 COLS) */}
      <Card className="lg:col-span-4 bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl flex flex-col justify-between min-w-0">
        <div>
          <CardHeader className="p-3 sm:p-5 pb-2 sm:pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Users className="w-4 h-4 text-procarni-blue" aria-hidden="true" />
                <CardTitle className="text-xs sm:text-sm font-bold text-procarni-dark uppercase tracking-wider">
                  Colaboradores
                </CardTitle>
              </div>
              <Badge variant="outline" className="text-[9px] sm:text-[10px] text-slate-600 bg-slate-50">
                {quincena === 'primera' ? '1.ª Qna' : '2.ª Qna'}
              </Badge>
            </div>
            <CardDescription className="text-[11px] sm:text-xs text-slate-500">
              Combos individuales a repartir en esta quincena.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-3 sm:p-5 pt-0 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="pc-emp" className="text-xs font-semibold text-slate-700">
                  PC (Cárnicos)
                </Label>
                <Input
                  onWheel={(e) => e.currentTarget.blur()}
                  id="pc-emp"
                  type="number"
                  min={0}
                  value={employeesPC === 0 ? '' : employeesPC}
                  placeholder="0"
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setEmployeesPC(parseInt(e.target.value, 10) || 0)}
                  className="h-10 text-sm font-mono font-medium focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ma-emp" className="text-xs font-semibold text-slate-700">
                  MA (Montano)
                </Label>
                <Input
                  onWheel={(e) => e.currentTarget.blur()}
                  id="ma-emp"
                  type="number"
                  min={0}
                  value={employeesMA === 0 ? '' : employeesMA}
                  placeholder="0"
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setEmployeesMA(parseInt(e.target.value, 10) || 0)}
                  className="h-10 text-sm font-mono font-medium focus-visible:ring-procarni-primary/20 placeholder:text-slate-300"
                />
              </div>
            </div>
          </CardContent>
        </div>

        <div className="p-3 pt-0 sm:p-5 sm:pt-0">
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Nómina:</span>
            <span className="text-xs sm:text-sm font-mono font-bold text-procarni-dark">
              {employeesPC + employeesMA} colaboradores
            </span>
          </div>
        </div>
      </Card>

      {/* BENTO ITEM 2: FECHA CONTEO & DÍAS DE TRANSICIÓN (8 COLS) */}
      <Card className="lg:col-span-8 bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl flex flex-col justify-between min-w-0">
        <div>
          <CardHeader className="p-3 sm:p-5 pb-2 sm:pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Calendar className="w-4 h-4 text-procarni-blue shrink-0" aria-hidden="true" />
                <CardTitle className="text-xs sm:text-sm font-bold text-procarni-dark uppercase tracking-wider truncate">
                  Fecha Conteo & Días de Transición
                </CardTitle>
              </div>
              {tp && (
                <Badge
                  variant="outline"
                  className="text-[9px] sm:text-[10px] text-procarni-blue bg-blue-50/50 border-blue-200/60 font-mono font-bold"
                >
                  {tp.daysRemaining} {tp.daysRemaining === 1 ? 'día previo' : 'días previos'}
                </Badge>
              )}
            </div>
            <CardDescription className="text-[11px] sm:text-xs text-slate-500 truncate">
              Deducción de consumo continuo previo al inicio de quincena ({tp?.targetStartDate || targetQuincenaDate})
            </CardDescription>
          </CardHeader>
          <CardContent className="p-3 sm:p-5 pt-0 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="calc-date" className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                  Fecha Conteo
                </Label>
                <Input
                  id="calc-date"
                  type="date"
                  value={calculationDate}
                  onChange={(e) => {
                    setCalculationDate(e.target.value);
                    setManualDaysOverride(null);
                  }}
                  className="h-9 text-xs font-mono bg-white"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="target-qna-date" className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                  Fecha Quincena
                </Label>
                <Input
                  id="target-qna-date"
                  type="date"
                  value={targetQuincenaDate}
                  onChange={(e) => {
                    setTargetQuincenaDateOverride(e.target.value);
                    setManualDaysOverride(null);
                  }}
                  className="h-9 text-xs font-mono bg-white"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="manual-days" className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                    Días Previos
                  </Label>
                  {(manualDaysOverride !== null || targetQuincenaDateOverride !== null) && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualDaysOverride(null);
                        setTargetQuincenaDateOverride(null);
                      }}
                      className="text-[10px] text-procarni-primary hover:underline font-bold"
                      title="Restablecer a días automáticos según calendario"
                    >
                      Auto ({autoCalculatedDays}d)
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <Input
                    id="manual-days"
                    type="number"
                    min={0}
                    max={31}
                    value={daysUntilQuincena}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setManualDaysOverride(isNaN(val) ? 0 : Math.max(0, val));
                    }}
                    className="h-9 text-xs font-mono font-bold text-center bg-white pr-5"
                  />
                  <span className="absolute right-2.5 text-[10px] text-slate-400 font-bold pointer-events-none">d</span>
                </div>
              </div>
            </div>

            {hasTransitionDays && tp ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5 text-[11px]">
                {/* Arroz */}
                <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-0.5">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>Arroz:</span>
                    <span className="text-amber-700 font-mono">-{tp.arrozIntermediateConsumptionKg} kg</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>
                      {tp.daysRemaining}d @ {tp.arrozDailyRateKg}k/d
                    </span>
                    {tp.isRiceDeficit ? (
                      <span className="text-red-600 font-bold">Faltan {tp.riceDeficitKg}kg</span>
                    ) : (
                      <span className="text-emerald-700 font-bold">Neto: {tp.arrozProjectedStockKg}kg</span>
                    )}
                  </div>
                </div>
                {/* Papel */}
                <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-0.5">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>Papel:</span>
                    <span className="text-amber-700 font-mono">-{tp.papelIntermediateConsumptionRollos} rollos</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>
                      {tp.daysRemaining}d @ {tp.papelDailyRateRollos}u/d
                    </span>
                    {tp.isPapelDeficit ? (
                      <span className="text-red-600 font-bold">Faltan {tp.papelDeficitRollos}u</span>
                    ) : (
                      <span className="text-emerald-700 font-bold">Neto: {tp.papelProjectedStockRollos}u</span>
                    )}
                  </div>
                </div>
                {/* Azúcar */}
                <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-0.5">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>Azúcar:</span>
                    <span className="text-amber-700 font-mono">-{tp.azucarIntermediateConsumptionKg} kg</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>
                      {tp.daysRemaining}d @ {tp.azucarDailyRateKg}k/d
                    </span>
                    {tp.isAzucarDeficit ? (
                      <span className="text-red-600 font-bold">Faltan {tp.azucarDeficitKg}kg</span>
                    ) : (
                      <span className="text-emerald-700 font-bold">Neto: {tp.azucarProjectedStockKg}kg</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-500 text-center">
                Sin días de transición (el conteo coincide exactamente con el inicio de quincena).
              </div>
            )}
          </CardContent>
        </div>
      </Card>

      {/* BENTO ITEM 3: EXISTENCIAS EN ALMACÉN DE DOTACIÓN (ANCHO COMPLETO 12 COLS) */}
      <Card className="lg:col-span-12 bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl min-w-0">
        <CardHeader className="p-3 sm:p-6 pb-2 sm:pb-3 flex flex-row items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Package className="w-4 h-4 text-procarni-primary shrink-0" aria-hidden="true" />
              <CardTitle className="text-xs sm:text-sm font-bold text-procarni-dark uppercase tracking-wider truncate">
                Existencias en Almacén (Stock)
              </CardTitle>
            </div>
            <CardDescription className="text-[11px] sm:text-xs text-slate-500 truncate">
              Inventario físico global deducible. Registra bultos y/o sueltos.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-[9px] sm:text-[10px] bg-red-50 text-procarni-primary font-bold shrink-0">
            Descuento Global
          </Badge>
        </CardHeader>
        <CardContent className="p-2.5 sm:p-6 pt-0 sm:pt-1">
          {/* MOBILE STACKED CARDS (< md) */}
          <div className="block md:hidden space-y-2.5">
            {stockItems.map((item) => {
              const current = stock[item.key];
              const physicalUnits = current.bultos * item.unitsPerPackage + current.looseUnits;
              const transInfo = getTransitionInfo(item.key);

              return (
                <div
                  key={item.key}
                  className={`p-2.5 sm:p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 ${
                    item.disabled ? 'opacity-40' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 text-xs sm:text-sm block">{item.label}</span>
                      {item.subtitle && <span className="text-[9px] text-slate-400 font-normal">{item.subtitle}</span>}
                    </div>
                    <Badge variant="outline" className="text-[9px] sm:text-[10px] font-mono text-slate-600 bg-white">
                      {item.unitsPerPackage} und/bulto
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-0.5">
                      <Label
                        htmlFor={`mob-${item.key}-bultos`}
                        className="text-[9px] uppercase font-bold text-procarni-blue tracking-wider"
                      >
                        Bultos
                      </Label>
                      <Input
                        id={`mob-${item.key}-bultos`}
                        onWheel={(e) => e.currentTarget.blur()}
                        type="number"
                        min={0}
                        disabled={item.disabled}
                        value={current.bultos === 0 ? '' : current.bultos}
                        placeholder="0"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => updateStock(item.key, 'bultos', parseInt(e.target.value, 10) || 0)}
                        className="h-10 text-sm text-center font-mono font-bold bg-white placeholder:text-slate-300 disabled:bg-slate-100"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <Label
                        htmlFor={`mob-${item.key}-loose`}
                        className="text-[9px] uppercase font-bold text-amber-700 tracking-wider"
                      >
                        {item.looseLabelMobile}
                      </Label>
                      <Input
                        id={`mob-${item.key}-loose`}
                        onWheel={(e) => e.currentTarget.blur()}
                        type="number"
                        min={0}
                        disabled={item.disabled}
                        value={current.looseUnits === 0 ? '' : current.looseUnits}
                        placeholder="0"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => updateStock(item.key, 'looseUnits', parseInt(e.target.value, 10) || 0)}
                        className="h-10 text-sm text-center font-mono font-bold bg-white placeholder:text-slate-300 disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                  {transInfo ? (
                    <div className="pt-1.5 border-t border-slate-200/80 space-y-1 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-600">
                        <span>Stock Físico Contado:</span>
                        <span className="font-mono font-bold">
                          {physicalUnits} {item.unitSuffix}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-amber-700 font-medium">
                        <span>Consumo previo ({transInfo.dailyText}):</span>
                        <span className="font-mono font-bold">{transInfo.consumedText}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                        <span className="text-slate-700 font-bold text-[11px]">Deducción Neta Quincena:</span>
                        <span className="font-mono font-bold text-procarni-primary text-xs sm:text-sm">
                          {transInfo.projectedText}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/80 text-xs">
                      <span className="text-slate-500 font-medium text-[11px]">Total Deducido:</span>
                      <span className="font-mono font-bold text-procarni-primary text-xs sm:text-sm">
                        {item.disabled ? '0' : `${physicalUnits} ${item.unitSuffix}`}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* DESKTOP TABLE (>= md) */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Existencias en Almacén"
            className="hidden md:block overflow-x-auto"
          >
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400">
                  <th className="text-left pb-2 font-semibold">Insumo</th>
                  <th className="text-center pb-2 font-semibold">Presentación</th>
                  <th className="text-center pb-2 font-semibold text-procarni-blue">Bultos Completos</th>
                  <th className="text-center pb-2 font-semibold text-amber-700">Und / Kg Sueltos</th>
                  <th className="text-center pb-2 font-semibold text-procarni-dark">
                    Total Deducido al Inicio de Quincena
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockItems.map((item) => {
                  const current = stock[item.key];
                  const physicalUnits = current.bultos * item.unitsPerPackage + current.looseUnits;
                  const transInfo = getTransitionInfo(item.key);

                  return (
                    <tr key={item.key} className={item.disabled ? 'opacity-40 bg-slate-50/50' : ''}>
                      <td className="py-2.5 font-bold text-slate-800">
                        {item.desktopLabel}
                        {item.subtitle && (
                          <span className="text-[10px] text-slate-400 block font-normal">({item.subtitle})</span>
                        )}
                      </td>
                      <td className="text-center text-slate-500 font-mono">{item.unitsPerPackage} und/bulto</td>
                      <td className="text-center px-2">
                        <Input
                          aria-label={`Bultos de ${item.desktopLabel}`}
                          onWheel={(e) => e.currentTarget.blur()}
                          type="number"
                          min={0}
                          disabled={item.disabled}
                          value={current.bultos === 0 ? '' : current.bultos}
                          placeholder="0"
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => updateStock(item.key, 'bultos', parseInt(e.target.value, 10) || 0)}
                          className="h-8 w-24 mx-auto text-center font-mono text-xs placeholder:text-slate-300"
                        />
                      </td>
                      <td className="text-center px-2">
                        <Input
                          aria-label={`Unidades sueltas de ${item.desktopLabel}`}
                          onWheel={(e) => e.currentTarget.blur()}
                          type="number"
                          min={0}
                          disabled={item.disabled}
                          value={current.looseUnits === 0 ? '' : current.looseUnits}
                          placeholder="0"
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => updateStock(item.key, 'looseUnits', parseInt(e.target.value, 10) || 0)}
                          className="h-8 w-24 mx-auto text-center font-mono text-xs placeholder:text-slate-300"
                        />
                      </td>
                      <td className="text-center py-2">
                        {transInfo ? (
                          <div className="flex flex-col items-center">
                            <span className="font-mono font-bold text-procarni-primary text-sm">
                              {transInfo.projectedText}
                            </span>
                            <span className="text-[10px] text-amber-700 font-medium">
                              Físico: {physicalUnits} {item.unitSuffix} {transInfo.consumedText} ({transInfo.dailyText})
                            </span>
                            {transInfo.isDeficit && (
                              <span className="text-[9px] text-red-600 font-bold">{transInfo.deficitText}</span>
                            )}
                          </div>
                        ) : (
                          <span className="font-mono font-bold text-procarni-primary text-sm">
                            {item.disabled ? '0' : `${physicalUnits} ${item.unitSuffix}`}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
