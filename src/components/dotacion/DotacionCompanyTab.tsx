import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Minus, Plus } from 'lucide-react';
import { CompanyCalculationResult } from '@/types/dotacion';

interface DotacionCompanyTabProps {
  company: 'pc' | 'ma';
  companyName: string;
  data: CompanyCalculationResult;
  onModifyAdjustment: (productId: string, company: 'pc' | 'ma', delta: number) => void;
}

export const DotacionCompanyTab: React.FC<DotacionCompanyTabProps> = ({
  company,
  companyName,
  data,
  onModifyAdjustment,
}) => {
  const isPC = company === 'pc';
  const headerBg = isPC ? 'bg-blue-50/50 border-blue-100' : 'bg-emerald-50/50 border-emerald-100';
  const titleColor = isPC ? 'text-procarni-blue' : 'text-procarni-secondary';
  const badgeBg = isPC ? 'bg-procarni-blue' : 'bg-procarni-secondary';
  const btnHover = isPC
    ? 'hover:bg-blue-100 hover:text-procarni-blue'
    : 'hover:bg-emerald-100 hover:text-procarni-secondary';

  return (
    <Card className="bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl overflow-hidden min-w-0">
      <div className={`p-3 sm:p-4 border-b flex items-center justify-between gap-2 ${headerBg}`}>
        <div className="min-w-0">
          <h3 className={`text-xs sm:text-sm font-extrabold truncate ${titleColor}`}>
            Empresa {companyName} ({company.toUpperCase()}) — {data.employees} combos
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-500 truncate">
            Desglose analítico paso a paso de los requerimientos individuales.
          </p>
        </div>
        <Badge className={`${badgeBg} text-white font-mono font-bold text-xs shrink-0`}>
          {data.totalBultos} Bultos{data.totalLooseUnits > 0 ? ` + ${data.totalLooseUnits} Und` : ''}
        </Badge>
      </div>
      <div className="p-2.5 sm:p-4 space-y-3 sm:space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
          {data.items
            .filter((item) => item.includedInPeriod)
            .map((item) => (
              <div
                key={item.productId}
                className="p-3 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2 gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-slate-900 text-xs sm:text-sm block truncate">
                      {item.productName}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-slate-400 block truncate">
                      {item.brandDetail}
                    </span>
                  </div>
                  <div className="text-right flex items-center gap-1.5 shrink-0">
                    <div className="inline-flex items-center gap-1 bg-white px-1.5 py-0.5 rounded-lg border border-slate-200 shadow-xs">
                      <button
                        type="button"
                        disabled={item.bultosToBuy <= 0}
                        onClick={() => onModifyAdjustment(item.productId, company, -1)}
                        className={`w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center rounded-md bg-slate-50 text-slate-700 font-bold active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${btnHover}`}
                        aria-label={`Restar 1 bulto de ${item.productName} a ${company.toUpperCase()}`}
                        title={
                          item.bultosToBuy <= 0
                            ? 'No se puede reducir por debajo de 0'
                            : `Restar 1 bulto a ${company.toUpperCase()}`
                        }
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span
                        className={`text-sm sm:text-base font-mono font-extrabold min-w-[20px] sm:min-w-[24px] text-center ${titleColor}`}
                      >
                        {item.bultosToBuy}
                      </span>
                      <button
                        type="button"
                        onClick={() => onModifyAdjustment(item.productId, company, +1)}
                        className={`w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center rounded-md bg-slate-50 text-slate-700 font-bold active:scale-95 ${btnHover}`}
                        aria-label={`Sumar 1 bulto de ${item.productName} a ${company.toUpperCase()}`}
                        title={`Sumar 1 bulto a ${company.toUpperCase()}`}
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 font-mono hidden sm:inline">
                      bultos
                    </span>
                  </div>
                </div>

                <div className="text-[11px] sm:text-xs space-y-1 text-slate-600 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      Combos ({data.employees} × {item.unitsPerCombo}):
                    </span>
                    <span className="font-mono font-medium">{item.comboUnitsNeeded} und</span>
                  </div>
                  {item.fixedAdditionUnits > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Adición Fija ({item.fixedAdditionLabel}):</span>
                      <span className="font-mono font-semibold">+{item.fixedAdditionUnits} und</span>
                    </div>
                  )}
                  {item.stockDeductionUnits > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Deducción Stock ({item.stockDeductionDetail}):</span>
                      <span className="font-mono font-semibold">-{item.stockDeductionUnits} und</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1">
                    <span>Necesidad Neta:</span>
                    <span className="font-mono">
                      {item.netUnitsNeeded} und (calc: {item.calculatedBultos} b)
                    </span>
                  </div>
                  {item.optimizationNote && (
                    <div className="p-2 bg-amber-50 text-amber-800 rounded-lg text-[10px] sm:text-[11px] font-medium border border-amber-200/60 mt-2">
                      {item.optimizationNote}
                    </div>
                  )}
                </div>
              </div>
            ))}
        </div>
      </div>
    </Card>
  );
};
