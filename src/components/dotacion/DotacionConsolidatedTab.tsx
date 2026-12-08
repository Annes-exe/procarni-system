import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Info, Minus, Plus, Package } from 'lucide-react';
import {
  ComedorConfig,
  FincaConfig,
  ProductPresentationConfig,
  DotacionCalculationResult,
  GlobalConsolidatedItem,
} from '@/types/dotacion';

interface DotacionConsolidatedTabProps {
  result: DotacionCalculationResult;
  comedor: ComedorConfig;
  finca: FincaConfig;
  papelUsoDiarioBultos: number;
  azucarUsoMesBultos: number;
  presentations: ProductPresentationConfig;
  employeesPC: number;
  employeesMA: number;
  onModifyAdjustment: (productId: string, company: 'pc' | 'ma', delta: number) => void;
}

const getBufferLabel = (item: GlobalConsolidatedItem) => {
  if (item.netSurplusUnits === 0) return '0 und (Exacto)';
  if (item.productId === 'arroz') return `+${item.netSurplusUnits} kg (Comedor)`;
  if (item.productId === 'papel') return `+${item.netSurplusUnits} rollos (Planta)`;
  if (item.productId === 'azucar') return `+${item.netSurplusUnits} kg (Cafetería)`;
  if (item.isWithinTolerance) return `+${item.netSurplusUnits} und (≤${item.maxSurplusAllowed} tol.)`;
  return `+${item.netSurplusUnits} und`;
};

const getBufferBadgeClass = (item: GlobalConsolidatedItem, isMobile = false) => {
  if (item.netSurplusUnits === 0) {
    return isMobile
      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
      : 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  }
  if (
    item.productId === 'arroz' ||
    item.productId === 'papel' ||
    item.productId === 'azucar' ||
    (item.isWithinTolerance && item.netSurplusUnits > 0)
  ) {
    return 'bg-blue-50 text-blue-700 border border-blue-200';
  }
  if (item.hasDeficitAlert) {
    return isMobile
      ? 'bg-red-100 text-red-800'
      : 'bg-red-50 text-red-700 border border-red-200';
  }
  return isMobile ? 'bg-slate-100 text-slate-700' : 'text-slate-600';
};

export const DotacionConsolidatedTab: React.FC<DotacionConsolidatedTabProps> = ({
  result,
  comedor,
  finca,
  papelUsoDiarioBultos,
  azucarUsoMesBultos,
  presentations,
  employeesPC,
  employeesMA,
  onModifyAdjustment,
}) => {
  const includedItems = result.globalItems.filter((x) => x.includedInPeriod);
  const totalComboUnits = includedItems.reduce((acc, x) => acc + x.totalComboUnits, 0);
  const totalFixedUnits = includedItems.reduce((acc, x) => acc + x.totalFixedUnits, 0);
  const totalStockDeductedUnits = includedItems.reduce((acc, x) => acc + x.totalStockDeductedUnits, 0);
  const totalNetSurplusUnits = includedItems.reduce((acc, x) => acc + x.netSurplusUnits, 0);

  const fallbackFixedTotal =
    comedor.kgPerDay * comedor.days +
    finca.bultosHarina * presentations.harinaUnitsPerPackage +
    papelUsoDiarioBultos * presentations.papelUnitsPerPackage +
    Math.round(azucarUsoMesBultos * presentations.azucarUnitsPerPackage);

  return (
    <div className="space-y-4 min-w-0">
      <Card className="bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl overflow-hidden min-w-0">
        <div className="p-3 sm:p-4 bg-slate-50/60 border-b border-slate-200/80 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-procarni-dark flex items-center gap-1.5 flex-wrap">
              <span>Resumen Consolidado de Compra</span>
              <Badge variant="outline" className="text-[9px] sm:text-[10px] text-slate-600 font-normal">
                Ajustable (+ / -)
              </Badge>
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              Ajusta libremente los bultos a comprar para cada empresa.
            </p>
          </div>
          <Badge className="bg-procarni-primary text-white font-mono font-bold text-[11px] sm:text-xs shrink-0">
            {result.totalGlobalBultos} Bultos
          </Badge>
        </div>

        {/* Banner Informativo Adiciones Fijas en Consolidado */}
        <div className="m-2.5 sm:mx-4 sm:mt-3 p-2.5 sm:p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex flex-wrap items-center justify-between gap-2.5 text-xs min-w-0">
          <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 text-[11px] sm:text-xs">
              <span className="font-bold text-slate-900 block sm:inline">Adiciones Fijas Operativas:</span>
              <span className="text-slate-600 sm:ml-1.5 leading-relaxed break-words">
                <strong>Comedor:</strong> +{comedor.kgPerDay * comedor.days} kg Arroz &nbsp;|&nbsp;
                <strong>Finca:</strong> +{finca.bultosHarina} bulto{finca.bultosHarina > 1 ? 's' : ''} Harina (
                {finca.bultosHarina * presentations.harinaUnitsPerPackage} und) &nbsp;|&nbsp;
                <strong>Papel Planta:</strong> +{papelUsoDiarioBultos} bulto (
                {papelUsoDiarioBultos * presentations.papelUnitsPerPackage} und) &nbsp;|&nbsp;
                <strong>Cafetería:</strong> +{azucarUsoMesBultos} bulto{azucarUsoMesBultos === 1 ? '' : 's'} Azúcar (
                {Math.round(azucarUsoMesBultos * presentations.azucarUnitsPerPackage)} kg).
              </span>
            </div>
          </div>
          <Badge
            variant="outline"
            className="bg-white text-slate-600 border-slate-200 font-mono font-medium text-[10px] sm:text-[11px] shrink-0"
          >
            Total Adiciones: +{employeesPC + employeesMA > 0 ? totalFixedUnits : fallbackFixedTotal} und/kg
          </Badge>
        </div>

        {/* MOBILE STACKED CARDS (< md) */}
        <div className="block md:hidden p-2.5 sm:p-4 space-y-3 sm:space-y-4">
          {result.globalItems.map((item) => {
            if (!item.includedInPeriod) {
              return (
                <div key={item.productId} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 opacity-40">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-500 text-xs sm:text-sm">{item.productName}</span>
                    <span className="text-[9px] sm:text-[10px] font-mono text-slate-400">
                      {item.unitsPerPackage} und/bulto
                    </span>
                  </div>
                  <p className="text-[11px] italic text-slate-400 mt-1">Exclusivo para la 2.ª Quincena (Día 30)</p>
                </div>
              );
            }

            const pcCalcItem = result.pc.items.find((x) => x.productId === item.productId);
            const maCalcItem = result.ma.items.find((x) => x.productId === item.productId);

            return (
              <div
                key={item.productId}
                className="p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2.5 sm:space-y-3"
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">{item.productName}</h4>
                    <span className="text-[10px] sm:text-[11px] text-slate-400 block truncate">{item.brandDetail}</span>
                  </div>
                  <Badge variant="outline" className="text-[9px] sm:text-[10px] font-mono text-slate-600 bg-slate-50 shrink-0">
                    {item.unitsPerPackage} und/bulto
                  </Badge>
                </div>

                {item.hasSurplusOverlap && (
                  <div className="p-2 rounded-lg bg-amber-50 text-amber-900 text-[11px] font-semibold border border-amber-200/80 flex items-center gap-1.5">
                    <span aria-hidden="true">💡</span>
                    <span className="leading-tight">
                      {item.statusMessage || `Excedente: Puedes reducir ${item.surplusBultosCount} bulto en PC o MA`}
                    </span>
                  </div>
                )}
                {item.hasDeficitAlert && (
                  <div className="p-2 rounded-lg bg-red-50 text-procarni-primary text-[11px] font-bold border border-red-200/80 flex items-center gap-1.5">
                    <span aria-hidden="true">⚠️</span>
                    <span className="leading-tight">
                      {item.statusMessage || `Atención: Faltante de ${item.deficitBultosCount} bulto(s)`}
                    </span>
                  </div>
                )}
                {!item.hasSurplusOverlap && !item.hasDeficitAlert && (item.pcAdjustment !== 0 || item.maAdjustment !== 0) && (
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-medium border border-emerald-200/60 flex items-center gap-1.5">
                    <span aria-hidden="true">✓</span>
                    <span>Dotación balanceada exacta</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5 py-1.5 px-2.5 bg-slate-50 rounded-lg text-center text-xs">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Combos</span>
                    <span className="font-mono font-semibold text-slate-800 text-[11px] sm:text-xs">
                      {item.totalComboUnits} und
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-emerald-700 block">Fijo</span>
                    <span className="font-mono font-semibold text-emerald-800 text-[11px] sm:text-xs">
                      {item.totalFixedUnits > 0
                        ? `+${item.totalFixedUnits} ${item.productId === 'arroz' ? 'kg' : 'und'}`
                        : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-amber-700 block">Stock</span>
                    <span className="font-mono font-semibold text-amber-800 text-[11px] sm:text-xs">
                      {item.totalStockDeductedUnits > 0 ? `-${item.totalStockDeductedUnits}` : '0'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  {/* Bultos PC Stepper */}
                  <div className="p-2 rounded-lg sm:rounded-xl bg-blue-50/60 border border-blue-200/80 flex flex-col items-center justify-between space-y-1.5">
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-procarni-blue tracking-wider">
                      Bultos PC
                    </span>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        disabled={item.pcBultos <= 0}
                        onClick={() => onModifyAdjustment(item.productId, 'pc', -1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white hover:bg-blue-100 text-procarni-blue font-bold shadow-xs active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                        aria-label={`Restar 1 bulto de ${item.productName} para PC`}
                        title="Restar 1 bulto a PC"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <span className="font-mono font-extrabold text-procarni-blue text-base sm:text-lg min-w-[22px] sm:min-w-[28px] text-center">
                        {item.pcBultos}
                      </span>
                      <button
                        type="button"
                        onClick={() => onModifyAdjustment(item.productId, 'pc', +1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white hover:bg-blue-100 text-procarni-blue font-bold shadow-xs active:scale-95"
                        aria-label={`Sumar 1 bulto de ${item.productName} para PC`}
                        title="Sumar 1 bulto a PC"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="text-[9px] sm:text-[10px] font-mono text-slate-500 text-center min-h-[14px]">
                      {item.pcLooseUnitsToBuy > 0 ? (
                        <span className="text-procarni-blue font-semibold">
                          +{item.pcLooseUnitsToBuy} u{' '}
                          {item.pcAdjustment !== 0
                            ? `(${item.pcAdjustment > 0 ? `+${item.pcAdjustment}` : item.pcAdjustment} aj)`
                            : ''}
                        </span>
                      ) : item.pcAdjustment !== 0 ? (
                        <span className="text-amber-700 font-semibold">
                          {item.pcAdjustment > 0 ? `+${item.pcAdjustment}` : item.pcAdjustment} aj.
                        </span>
                      ) : (
                        <span className="text-slate-400">calc: {pcCalcItem?.calculatedBultos}</span>
                      )}
                    </div>
                  </div>

                  {/* Bultos MA Stepper */}
                  <div className="p-2 rounded-lg sm:rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col items-center justify-between space-y-1.5">
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-procarni-secondary tracking-wider">
                      Bultos MA
                    </span>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        disabled={item.maBultos <= 0}
                        onClick={() => onModifyAdjustment(item.productId, 'ma', -1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white hover:bg-emerald-100 text-procarni-secondary font-bold shadow-xs active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                        aria-label={`Restar 1 bulto de ${item.productName} para MA`}
                        title="Restar 1 bulto a MA"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <span className="font-mono font-extrabold text-procarni-secondary text-base sm:text-lg min-w-[22px] sm:min-w-[28px] text-center">
                        {item.maBultos}
                      </span>
                      <button
                        type="button"
                        onClick={() => onModifyAdjustment(item.productId, 'ma', +1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white hover:bg-emerald-100 text-procarni-secondary font-bold shadow-xs active:scale-95"
                        aria-label={`Sumar 1 bulto de ${item.productName} para MA`}
                        title="Sumar 1 bulto a MA"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="text-[9px] sm:text-[10px] font-mono text-slate-500 text-center min-h-[14px]">
                      {item.maLooseUnitsToBuy > 0 ? (
                        <span className="text-procarni-secondary font-semibold">
                          +{item.maLooseUnitsToBuy} u{' '}
                          {item.maAdjustment !== 0
                            ? `(${item.maAdjustment > 0 ? `+${item.maAdjustment}` : item.maAdjustment} aj)`
                            : ''}
                        </span>
                      ) : item.maAdjustment !== 0 ? (
                        <span className="text-amber-700 font-semibold">
                          {item.maAdjustment > 0 ? `+${item.maAdjustment}` : item.maAdjustment} aj.
                        </span>
                      ) : (
                        <span className="text-slate-400">calc: {maCalcItem?.calculatedBultos}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg sm:rounded-xl bg-red-50/80 border border-red-200/80">
                  <div>
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-procarni-primary block tracking-wider">
                      Total a Comprar {item.purchaseMode === 'mixto' ? '(Mixto)' : ''}
                    </span>
                    <span className="font-mono font-extrabold text-procarni-primary text-base sm:text-lg leading-tight">
                      {item.orderSummaryLabel}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Buffer Sobrante
                    </span>
                    <span className={`font-mono font-bold text-[10px] sm:text-xs px-2 py-0.5 rounded ${getBufferBadgeClass(item, true)}`}>
                      {getBufferLabel(item)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Mobile Totals Summary Card */}
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900 text-white space-y-2.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-slate-300">
                Totales Consolidados
              </span>
              <Badge className="bg-procarni-primary text-white font-mono text-xs">
                {result.totalGlobalBultos} Bultos Totales
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">Combos:</span>
                <span className="font-mono font-bold text-slate-200">{totalComboUnits} und</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">Fijo:</span>
                <span className="font-mono font-bold text-emerald-400">+{totalFixedUnits} und</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">Bultos PC:</span>
                <span className="font-mono font-bold text-blue-300">{result.pc.totalBultos} b</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">Bultos MA:</span>
                <span className="font-mono font-bold text-emerald-300">{result.ma.totalBultos} b</span>
              </div>
            </div>
          </div>
        </div>

        {/* DESKTOP TABLE (>= md) */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Resumen Consolidado de Compra"
          className="hidden md:block overflow-x-auto"
        >
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 text-[10px] uppercase font-bold text-slate-500">
                <TableHead className="font-bold">Insumo</TableHead>
                <TableHead className="text-center font-bold">Presentación</TableHead>
                <TableHead className="text-center font-bold">Total Combos</TableHead>
                <TableHead className="text-center font-bold text-emerald-800">Fijo (Comedor / Finca)</TableHead>
                <TableHead className="text-center font-bold text-amber-600">Stock Almacén</TableHead>
                <TableHead className="text-center font-bold text-procarni-blue">Bultos PC (Ajuste)</TableHead>
                <TableHead className="text-center font-bold text-procarni-secondary">Bultos MA (Ajuste)</TableHead>
                <TableHead className="text-center font-bold text-procarni-primary bg-red-50/50">
                  Total a Comprar
                </TableHead>
                <TableHead className="text-center font-bold">Buffer Sobrante</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="text-xs divide-y divide-slate-100">
              {result.globalItems.map((item) => {
                if (!item.includedInPeriod) {
                  return (
                    <TableRow key={item.productId} className="opacity-40 bg-slate-50/40">
                      <TableCell className="font-semibold text-slate-500">{item.productName}</TableCell>
                      <TableCell className="text-center text-slate-400 font-mono">{item.unitsPerPackage} und/bulto</TableCell>
                      <TableCell colSpan={7} className="text-center italic text-slate-400">
                        Exclusivo para la 2.ª Quincena (Día 30)
                      </TableCell>
                    </TableRow>
                  );
                }

                const pcCalcItem = result.pc.items.find((x) => x.productId === item.productId);
                const maCalcItem = result.ma.items.find((x) => x.productId === item.productId);

                return (
                  <TableRow key={item.productId} className="hover:bg-blue-50/20 transition-colors">
                    <TableCell className="font-bold text-slate-900">
                      {item.productName}
                      <span className="block text-[11px] text-slate-400 font-normal">{item.brandDetail}</span>
                      {item.hasSurplusOverlap && (
                        <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-200/80 animate-in fade-in">
                          💡 {item.statusMessage || `Excedente: Puedes reducir ${item.surplusBultosCount} bulto en PC o MA`}
                        </span>
                      )}
                      {item.hasDeficitAlert && (
                        <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-red-50 text-procarni-primary text-[10px] font-bold border border-red-200/80 animate-in fade-in">
                          ⚠️ {item.statusMessage || `Atención: Faltante de ${item.deficitBultosCount} bulto(s)`}
                        </span>
                      )}
                      {!item.hasSurplusOverlap && !item.hasDeficitAlert && (item.pcAdjustment !== 0 || item.maAdjustment !== 0) && (
                        <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-medium border border-emerald-200/60 animate-in fade-in">
                          ✓ Dotación balanceada exacta
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center font-mono text-slate-600">
                      {item.unitsPerPackage} und/bulto
                    </TableCell>
                    <TableCell className="text-center font-mono font-medium">{item.totalComboUnits} und</TableCell>
                    <TableCell className="text-center font-mono">
                      {item.totalFixedUnits > 0 ? (
                        <div className="py-0.5">
                          <span className="text-emerald-700 font-extrabold text-xs block">
                            +{item.totalFixedUnits} {item.productId === 'arroz' ? 'kg' : 'und'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium font-sans block leading-tight">
                            {item.totalFixedLabel}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center font-mono text-amber-700 font-medium">
                      {item.totalStockDeductedUnits > 0 ? (
                        <span>
                          -{item.totalStockDeductedUnits}{' '}
                          {item.productId === 'arroz' || item.productId === 'azucar' || item.productId === 'harina'
                            ? 'kg'
                            : item.productId === 'papel'
                              ? 'rollos'
                              : item.productId === 'jabon'
                                ? 'barras'
                                : 'und'}
                          <span className="block text-[10px] text-slate-400">({item.stockSummaryLabel})</span>
                        </span>
                      ) : (
                        '0'
                      )}
                    </TableCell>

                    {/* Bultos PC con Ajuste Manual */}
                    <TableCell className="text-center align-middle py-2">
                      <div className="flex flex-col items-center justify-center min-h-[48px]">
                        <div className="inline-flex items-center gap-1 bg-blue-50/80 px-2 py-1 rounded-xl border border-blue-200/80 shrink-0">
                          <button
                            type="button"
                            disabled={item.pcBultos <= 0}
                            onClick={() => onModifyAdjustment(item.productId, 'pc', -1)}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white hover:bg-blue-100 text-procarni-blue font-bold shadow-xs active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white"
                            aria-label={`Restar 1 bulto de ${item.productName} para PC`}
                            title={item.pcBultos <= 0 ? 'No se puede reducir por debajo de 0' : 'Restar 1 bulto a PC'}
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="font-mono font-extrabold text-procarni-blue text-sm min-w-[20px] text-center">
                            {item.pcBultos}
                          </span>
                          <button
                            type="button"
                            onClick={() => onModifyAdjustment(item.productId, 'pc', +1)}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white hover:bg-blue-100 text-procarni-blue font-bold shadow-xs active:scale-90"
                            aria-label={`Sumar 1 bulto de ${item.productName} para PC`}
                            title="Sumar 1 bulto a PC"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="h-4 flex items-center justify-center mt-0.5">
                          {item.pcLooseUnitsToBuy > 0 ? (
                            <span className="text-procarni-blue font-semibold">
                              +{item.pcLooseUnitsToBuy} u{' '}
                              {item.pcAdjustment !== 0
                                ? `(${item.pcAdjustment > 0 ? `+${item.pcAdjustment}` : item.pcAdjustment} aj)`
                                : ''}
                            </span>
                          ) : item.pcAdjustment !== 0 ? (
                            <span className="text-[10px] font-mono text-amber-700 font-semibold leading-none whitespace-nowrap">
                              {item.pcAdjustment > 0 ? `+${item.pcAdjustment}` : item.pcAdjustment} aj. (calc:{' '}
                              {pcCalcItem?.calculatedBultos})
                            </span>
                          ) : (
                            <span
                              className="text-[10px] font-mono text-transparent select-none leading-none opacity-0 pointer-events-none"
                              aria-hidden="true"
                            >
                              0 aj. (calc: 0)
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Bultos MA con Ajuste Manual */}
                    <TableCell className="text-center align-middle py-2">
                      <div className="flex flex-col items-center justify-center min-h-[48px]">
                        <div className="inline-flex items-center gap-1 bg-emerald-50/80 px-2 py-1 rounded-xl border border-emerald-200/80 shrink-0">
                          <button
                            type="button"
                            disabled={item.maBultos <= 0}
                            onClick={() => onModifyAdjustment(item.productId, 'ma', -1)}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white hover:bg-emerald-100 text-procarni-secondary font-bold shadow-xs active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white"
                            aria-label={`Restar 1 bulto de ${item.productName} para MA`}
                            title={item.maBultos <= 0 ? 'No se puede reducir por debajo de 0' : 'Restar 1 bulto a MA'}
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="font-mono font-extrabold text-procarni-secondary text-sm min-w-[20px] text-center">
                            {item.maBultos}
                          </span>
                          <button
                            type="button"
                            onClick={() => onModifyAdjustment(item.productId, 'ma', +1)}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white hover:bg-emerald-100 text-procarni-secondary font-bold shadow-xs active:scale-90"
                            aria-label={`Sumar 1 bulto de ${item.productName} para MA`}
                            title="Sumar 1 bulto a MA"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="h-4 flex items-center justify-center mt-0.5">
                          {item.maLooseUnitsToBuy > 0 ? (
                            <span className="text-procarni-secondary font-semibold">
                              +{item.maLooseUnitsToBuy} u{' '}
                              {item.maAdjustment !== 0
                                ? `(${item.maAdjustment > 0 ? `+${item.maAdjustment}` : item.maAdjustment} aj)`
                                : ''}
                            </span>
                          ) : item.maAdjustment !== 0 ? (
                            <span className="text-[10px] font-mono text-amber-700 font-semibold leading-none whitespace-nowrap">
                              {item.maAdjustment > 0 ? `+${item.maAdjustment}` : item.maAdjustment} aj. (calc:{' '}
                              {maCalcItem?.calculatedBultos})
                            </span>
                          ) : (
                            <span
                              className="text-[10px] font-mono text-transparent select-none leading-none opacity-0 pointer-events-none"
                              aria-hidden="true"
                            >
                              0 aj. (calc: 0)
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-center font-mono font-extrabold text-procarni-primary text-sm sm:text-base bg-red-50/40">
                      {item.orderSummaryLabel}
                    </TableCell>

                    <TableCell className="text-center font-mono">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${getBufferBadgeClass(item)}`}>
                        {getBufferLabel(item)}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
              <TableRow className="bg-slate-100/90 font-bold border-t-2 border-slate-300">
                <TableCell className="font-extrabold text-procarni-dark uppercase text-[11px]">
                  Totales Consolidados
                </TableCell>
                <TableCell className="text-center font-mono text-slate-400 text-xs">-</TableCell>
                <TableCell className="text-center font-mono font-bold text-slate-700 text-xs">
                  {totalComboUnits} und
                </TableCell>
                <TableCell className="text-center font-mono">
                  <span className="text-emerald-800 font-extrabold text-xs block">+{totalFixedUnits} und</span>
                  <span className="text-[10px] text-slate-500 font-sans block font-medium leading-tight">
                    Fijo (Comedor + Finca + Diario + Mes)
                  </span>
                </TableCell>
                <TableCell className="text-center font-mono font-medium text-amber-700 text-xs">
                  -{totalStockDeductedUnits} und
                </TableCell>
                <TableCell className="text-center font-mono font-extrabold text-procarni-blue text-base">
                  {result.pc.totalBultos} bultos
                </TableCell>
                <TableCell className="text-center font-mono font-extrabold text-procarni-secondary text-base">
                  {result.ma.totalBultos} bultos
                </TableCell>
                <TableCell className="text-center font-mono font-extrabold text-procarni-primary text-lg bg-red-100/60">
                  {result.totalGlobalBultos} bultos
                </TableCell>
                <TableCell className="text-center font-mono text-slate-600 text-xs">{totalNetSurplusUnits} und</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* CUADRO DESGLOSE: DESTINOS DE INSUMOS */}
      {result.nonComboDestinations &&
        result.nonComboDestinations.length > 0 &&
        (() => {
          const comboItems = result.nonComboDestinations.filter((d) => d.category === 'combos');
          const contingencyItems = result.nonComboDestinations.filter((d) => d.category === 'contingencia');
          const operativoItems = result.nonComboDestinations.filter(
            (d) => d.category !== 'combos' && d.category !== 'contingencia'
          );
          const comboBultosTotal = comboItems.reduce((acc, d) => acc + d.equivalentBultos, 0);
          const contingencyBultosTotal = contingencyItems.reduce((acc, d) => acc + d.equivalentBultos, 0);
          const operativoBultosTotal = operativoItems.reduce((acc, d) => acc + d.equivalentBultos, 0);
          const totalDestinosBultos = comboBultosTotal + contingencyBultosTotal + operativoBultosTotal;

          return (
            <Card className="bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl overflow-hidden min-w-0">
              <div className="p-3 sm:p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-extrabold text-procarni-dark flex items-center gap-1.5 flex-wrap">
                    <Package className="w-4 h-4 text-procarni-blue" aria-hidden="true" />
                    <span>Destino de los Insumos (Combos + Usos Operativos)</span>
                    <Badge variant="outline" className="text-[9px] sm:text-[10px] text-blue-700 border-blue-300 bg-blue-50 font-semibold">
                      {result.totalEmployees} Combos de Personal
                    </Badge>
                    <Badge variant="outline" className="text-[9px] sm:text-[10px] text-emerald-700 border-emerald-300 bg-emerald-50 font-semibold">
                      Adiciones Operativas
                    </Badge>
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500">
                    Desglose consolidado: requerimiento para armado de combos individuales y consumo en áreas operativas
                    (Comedor, Finca, Planta, Cafetería).
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <Badge className="bg-procarni-blue text-white font-mono font-bold text-[11px] sm:text-xs">
                    Nómina: {comboBultosTotal.toFixed(1)} bto
                  </Badge>
                  {(result.totalContingencyCombos ?? 0) > 0 && (
                    <Badge className="bg-purple-700 text-white font-mono font-bold text-[11px] sm:text-xs">
                      Contingencia (+{result.totalContingencyCombos}): {contingencyBultosTotal.toFixed(1)} bto
                    </Badge>
                  )}
                  <Badge className="bg-procarni-secondary text-white font-mono font-bold text-[11px] sm:text-xs">
                    Operativo: {operativoBultosTotal.toFixed(1)} bto
                  </Badge>
                  <Badge variant="outline" className="border-slate-300 text-slate-800 font-mono font-extrabold text-[11px] sm:text-xs bg-white">
                    Gran Total: {totalDestinosBultos.toFixed(1)} bto
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-slate-50/40 border-b border-slate-100">
                <div className="p-3 sm:p-3.5">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 block">
                    Armado de Combos
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-lg font-extrabold font-mono text-procarni-blue">{comboBultosTotal.toFixed(1)} bultos eq.</span>
                    <span className="text-xs text-slate-500 font-medium">({result.totalEmployees} colaboradores)</span>
                  </div>
                </div>
                <div className="p-3 sm:p-3.5">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 block">
                    Consumos Operativos / Otros
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-lg font-extrabold font-mono text-procarni-secondary">
                      {operativoBultosTotal.toFixed(1)} bultos eq.
                    </span>
                    <span className="text-xs text-slate-500 font-medium">(Comedor, Finca, Planta, Cafetería)</span>
                  </div>
                </div>
                <div className="p-3 sm:p-3.5">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 block">
                    Requerimiento Bruto Total
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-lg font-extrabold font-mono text-procarni-dark">
                      {totalDestinosBultos.toFixed(1)} bultos eq.
                    </span>
                    <span className="text-xs text-slate-500 font-medium">(Antes de descontar inventario)</span>
                  </div>
                </div>
              </div>

              {/* Vista Móvil */}
              <div className="block md:hidden p-2.5 sm:p-4 space-y-2.5">
                {result.nonComboDestinations.map((d, idx) => {
                  const isCombo = d.category === 'combos';
                  const isContingency = d.category === 'contingencia';
                  const rowBg = isContingency
                    ? 'border-purple-200 bg-purple-50/30'
                    : isCombo
                      ? 'border-blue-200 bg-blue-50/30'
                      : 'border-slate-200 bg-slate-50/50';
                  return (
                    <div key={idx} className={`p-3 rounded-xl border space-y-1.5 ${rowBg}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${isCombo ? 'bg-procarni-blue' : 'bg-procarni-secondary'}`} />
                          {d.destination}
                        </span>
                        <span
                          className={`font-mono font-extrabold text-xs px-2 py-0.5 rounded border ${
                            isContingency
                              ? 'text-purple-700 bg-purple-50 border-purple-200'
                              : isCombo
                                ? 'text-procarni-blue bg-blue-50 border-blue-200'
                                : 'text-procarni-secondary bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          {d.quantityUnits} {d.unitLabel} ({d.equivalentBultos} bto)
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 font-medium">
                        Insumo: <span className="text-slate-800 font-bold">{d.productName}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 italic pt-1 border-t border-slate-200/60">
                        {d.observations}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Vista Desktop */}
              <div
                tabIndex={0}
                role="region"
                aria-label="Destino de los Insumos"
                className="hidden md:block overflow-x-auto"
              >
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 text-[10px] uppercase font-bold text-slate-500">
                      <TableHead>Destino / Área</TableHead>
                      <TableHead>Insumo Requerido</TableHead>
                      <TableHead className="text-center">Total Cantidad</TableHead>
                      <TableHead className="text-center">Equivalente en Bultos</TableHead>
                      <TableHead>Detalle / Criterio Operativo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs divide-y divide-slate-100">
                    {result.nonComboDestinations.map((d, idx) => {
                      const isCombo = d.category === 'combos';
                      const isContingency = d.category === 'contingencia';
                      const rowClass = isContingency ? 'bg-purple-50/20' : isCombo ? 'bg-blue-50/15' : '';
                      return (
                        <TableRow key={idx} className={`hover:bg-slate-50/60 ${rowClass}`}>
                          <TableCell className="font-bold text-slate-900">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                isContingency
                                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                  : isCombo
                                    ? 'bg-blue-50 text-procarni-blue border border-blue-200'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isContingency ? 'bg-purple-600' : isCombo ? 'bg-procarni-blue' : 'bg-emerald-600'
                                }`}
                              />
                              {d.destination}
                            </span>
                          </TableCell>
                          <TableCell className="font-medium text-slate-700">{d.productName}</TableCell>
                          <TableCell className="text-center font-mono font-extrabold text-procarni-dark text-sm">
                            {d.quantityUnits} {d.unitLabel}
                          </TableCell>
                          <TableCell
                            className={`text-center font-mono font-bold ${
                              isContingency ? 'text-purple-700' : isCombo ? 'text-procarni-blue' : 'text-procarni-secondary'
                            }`}
                          >
                            {d.equivalentBultos} bto
                          </TableCell>
                          <TableCell className="text-[11px] text-slate-500 font-sans">{d.observations}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </Card>
          );
        })()}
    </div>
  );
};
