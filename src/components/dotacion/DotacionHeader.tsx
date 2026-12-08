import React from 'react';
import { DynamicBreadcrumbs } from '@/components/DynamicBreadcrumbs';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Calendar,
  Download,
  RotateCcw,
  Sparkles,
  ShoppingCart,
  Bookmark,
  FileSpreadsheet,
} from 'lucide-react';
import { QuincenaTipo, PurchaseMode, ProductPurchaseModes } from '@/types/dotacion';
import { MONTH_NAMES } from '@/utils/dotacionCalculator';

interface DotacionHeaderProps {
  selectedMonth: number;
  setSelectedMonth: (val: number) => void;
  selectedYear: number;
  setSelectedYear: (val: number) => void;
  quincena: QuincenaTipo;
  setQuincena: (val: QuincenaTipo) => void;
  globalPurchaseMode: PurchaseMode;
  setGlobalPurchaseMode: (val: PurchaseMode) => void;
  setPurchaseModes: (val: Partial<ProductPurchaseModes>) => void;
  onLoadExample: () => void;
  onResetToZero: () => void;
  onSaveSnapshot: () => void;
  onOpenPODialog: () => void;
  onExportPDF: () => void;
}

export const DotacionHeader: React.FC<DotacionHeaderProps> = ({
  selectedMonth,
  setSelectedMonth,
  selectedYear,
  setSelectedYear,
  quincena,
  setQuincena,
  globalPurchaseMode,
  setGlobalPurchaseMode,
  setPurchaseModes,
  onLoadExample,
  onResetToZero,
  onSaveSnapshot,
  onOpenPODialog,
  onExportPDF,
}) => {
  const currentYear = new Date().getFullYear();

  return (
    <>
      {/* TOP ACTIONS & BREADCRUMBS */}
      <div className="flex flex-col gap-2.5 sm:gap-4 sm:flex-row sm:items-center sm:justify-between min-w-0">
        <div className="hidden sm:block">
          <DynamicBreadcrumbs />
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0 w-full sm:w-auto">
          <div className="w-full sm:w-auto max-w-full min-w-0 overflow-x-auto pb-0.5 sm:pb-0 no-scrollbar">
            <div className="flex items-center gap-1.5 w-max sm:w-auto">
              <Button
                variant="ghost"
                size="sm"
                onClick={onLoadExample}
                title="Cargar datos de ejemplo de la especificación"
                className="h-9 text-[11px] sm:text-xs font-semibold text-slate-500 hover:text-procarni-dark shrink-0 px-2.5 sm:px-3"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-slate-400" aria-hidden="true" />
                Cargar Ejemplo
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={onResetToZero}
                className="h-9 text-[11px] sm:text-xs border-slate-300 hover:bg-slate-100 font-semibold text-slate-700 shrink-0 px-2.5 sm:px-3"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1 text-slate-500" aria-hidden="true" />
                Reestablecer (0)
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={onSaveSnapshot}
                className="h-9 text-[11px] sm:text-xs font-semibold border-slate-300 hover:bg-slate-100 text-slate-700 shrink-0 px-2.5 sm:px-3"
              >
                <Bookmark className="w-3.5 h-3.5 mr-1 text-procarni-blue" aria-hidden="true" />
                Guardar Snapshot
              </Button>
            </div>
          </div>

          {/* Primary Mobile-First Actions */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <Button
              size="sm"
              onClick={onOpenPODialog}
              className="h-10 sm:h-9 text-xs font-bold bg-procarni-secondary hover:bg-[#0b4606] text-white shadow-sm transition-transform active:scale-95 w-full sm:w-auto px-3"
            >
              <ShoppingCart className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              Generar OC
            </Button>

            <Button
              size="sm"
              onClick={onExportPDF}
              className="h-10 sm:h-9 text-xs font-bold bg-procarni-primary hover:bg-[#6e0808] text-white shadow-sm transition-transform active:scale-95 w-full sm:w-auto px-3"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              PDF Procarni
            </Button>
          </div>
        </div>
      </div>

      {/* HEADER HERO SECTION */}
      <div className="relative overflow-hidden rounded-xl sm:rounded-3xl bg-gradient-to-r from-procarni-blue via-[#23355d] to-[#16223e] p-3.5 sm:p-6 md:p-8 text-white shadow-xl min-w-0">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5 sm:space-y-2 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[10px] sm:text-xs font-semibold border border-white/20">
              <Sparkles className="w-3 h-3 text-amber-300" aria-hidden="true" />
              <span>Módulo de Compras & Dotación Quincenal</span>
            </div>
            <h1 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight leading-tight text-balance">
              Cálculo y Distribución de Dotación Quincenal
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-300 font-normal max-w-2xl leading-relaxed text-pretty">
              Planificación mensual de dotación de alimentos y aseo para{' '}
              <strong className="text-white font-semibold">Productos Cárnicos</strong> y{' '}
              <strong className="text-white font-semibold">Montano Antilia</strong>. Ingresa existencias físicas y
              nómina, y ajusta dinámicamente los bultos a comprar.
            </p>
          </div>

          {/* PERÍODO SELECTOR CARD */}
          <div className="flex flex-col gap-2 bg-white/15 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-white/20 w-full md:w-auto md:min-w-[280px]">
            <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-300 tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-amber-300" aria-hidden="true" />
              Selección de Período y Quincena
            </span>

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <Select value={selectedMonth.toString()} onValueChange={(val) => setSelectedMonth(parseInt(val, 10))}>
                <SelectTrigger aria-label="Mes del período" className="h-9 sm:h-8 text-xs bg-white/90 text-slate-900 border-none font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {MONTH_NAMES.map((name, idx) => (
                    <SelectItem key={idx + 1} value={(idx + 1).toString()} className="text-xs">
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedYear.toString()} onValueChange={(val) => setSelectedYear(parseInt(val, 10))}>
                <SelectTrigger aria-label="Año del período" className="h-9 sm:h-8 text-xs bg-white/90 text-slate-900 border-none font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[currentYear - 1, currentYear, currentYear + 1].map((yr) => (
                    <SelectItem key={yr} value={yr.toString()} className="text-xs">
                      {yr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Quincena Switcher */}
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => setQuincena('primera')}
                className={`min-h-[36px] py-1 sm:py-1.5 px-2 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center ${
                  quincena === 'primera'
                    ? 'bg-white text-procarni-dark shadow-sm'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                1.ª Qna (Día 15)
              </button>
              <button
                type="button"
                onClick={() => setQuincena('segunda')}
                className={`min-h-[36px] py-1 sm:py-1.5 px-2 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1 ${
                  quincena === 'segunda'
                    ? 'bg-procarni-primary text-white shadow-sm ring-1 ring-white/50'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <span>2.ª Qna (Día 30)</span>
                <span className="text-[8px] sm:text-[9px] px-1 py-0.2 rounded bg-black/30 uppercase tracking-tighter">
                  Jabón
                </span>
              </button>
            </div>

            {/* Modalidad de Pedido Switcher */}
            <div className="pt-2 border-t border-white/10 space-y-1">
              <span className="text-[9px] uppercase font-bold text-slate-300 tracking-wider flex items-center justify-between">
                <span>Modalidad de Compra</span>
                <span className="text-[9px] text-amber-300 lowercase font-normal">
                  {globalPurchaseMode === 'mixto' ? '0 sobrante en almacén' : 'redondeo a bulto'}
                </span>
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setGlobalPurchaseMode('mixto');
                    setPurchaseModes({});
                  }}
                  className={`min-h-[36px] py-1 px-2 text-[10px] sm:text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1 ${
                    globalPurchaseMode === 'mixto'
                      ? 'bg-amber-400 text-slate-900 shadow-sm font-extrabold ring-1 ring-white/40'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                  title="Arroz, Papel y Azúcar en bultos (absorbido en consumo diario); Harina y Jabón con tolerancia 25%"
                >
                  <span>Mixto (Bultos+Und)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGlobalPurchaseMode('bultos');
                    setPurchaseModes({});
                  }}
                  className={`min-h-[36px] py-1 px-2 text-[10px] sm:text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1 ${
                    globalPurchaseMode === 'bultos'
                      ? 'bg-white text-slate-900 shadow-sm font-extrabold'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                  title="Redondeo tradicional en bultos enteros"
                >
                  <span>Solo Bultos</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
