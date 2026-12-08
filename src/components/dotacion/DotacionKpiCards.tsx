import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Package, Building2, Users } from 'lucide-react';
import { DotacionCalculationResult } from '@/types/dotacion';

interface DotacionKpiCardsProps {
  result: DotacionCalculationResult;
}

export const DotacionKpiCards: React.FC<DotacionKpiCardsProps> = ({ result }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 min-w-0">
      {/* Total Bultos Global */}
      <Card className="bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl min-w-0">
        <CardContent className="p-2.5 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              Total Bultos Compra
            </span>
            <div className="p-1 sm:p-2 rounded-lg sm:rounded-xl bg-red-50 text-procarni-primary shrink-0">
              <Package className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-3 flex flex-wrap items-baseline gap-1 sm:gap-2">
            <span className="text-xl sm:text-3xl font-extrabold font-mono text-procarni-primary">
              {result.totalGlobalBultos}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500 font-medium">bultos</span>
            {result.totalGlobalLooseUnits > 0 && (
              <span className="text-[10px] sm:text-xs font-mono font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                +{result.totalGlobalLooseUnits} und
              </span>
            )}
          </div>
          <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[11px] text-slate-400 font-medium truncate">
            {result.periodLabel}
          </p>
        </CardContent>
      </Card>

      {/* Bultos PC */}
      <Card className="bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl min-w-0">
        <CardContent className="p-2.5 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              Productos Cárnicos
            </span>
            <div className="p-1 sm:p-2 rounded-lg sm:rounded-xl bg-blue-50 text-procarni-blue shrink-0">
              <Building2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-3 flex items-baseline gap-1 sm:gap-2">
            <span className="text-xl sm:text-3xl font-extrabold font-mono text-procarni-dark">
              {result.pc.totalBultos}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500 font-medium">bultos</span>
          </div>
          <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[11px] text-slate-400 font-medium truncate">
            {result.pc.employees} colaboradores
          </p>
        </CardContent>
      </Card>

      {/* Bultos MA */}
      <Card className="bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl min-w-0">
        <CardContent className="p-2.5 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              Montano Antilia
            </span>
            <div className="p-1 sm:p-2 rounded-lg sm:rounded-xl bg-emerald-50 text-procarni-secondary shrink-0">
              <Building2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-3 flex items-baseline gap-1 sm:gap-2">
            <span className="text-xl sm:text-3xl font-extrabold font-mono text-procarni-dark">
              {result.ma.totalBultos}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500 font-medium">bultos</span>
          </div>
          <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[11px] text-slate-400 font-medium truncate">
            {result.ma.employees} colaboradores
          </p>
        </CardContent>
      </Card>

      {/* Total Combos */}
      <Card className="bg-white border-slate-200 shadow-sm rounded-xl sm:rounded-2xl min-w-0">
        <CardContent className="p-2.5 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              Nómina Total Quincena
            </span>
            <div className="p-1 sm:p-2 rounded-lg sm:rounded-xl bg-amber-50 text-amber-700 shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-3 flex items-baseline gap-1 sm:gap-2">
            <span className="text-xl sm:text-3xl font-extrabold font-mono text-procarni-dark">
              {result.totalEmployees}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500 font-medium">combos</span>
          </div>
          <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[11px] text-slate-400 font-medium truncate">
            PC: {result.pc.employees} + MA: {result.ma.employees}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
