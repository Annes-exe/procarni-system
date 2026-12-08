import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sparkles, CheckCircle2, AlertCircle, UserPlus } from 'lucide-react';
import { Supplier } from '@/integrations/supabase/types';
import { InvoiceHeaderInfo } from '@/utils/invoiceOcrParser';
import { SearchableSupplierSelectScanner } from './ScannerSelects';

interface ScannerHeaderSectionProps {
  headerInfo: InvoiceHeaderInfo;
  setHeaderInfo: React.Dispatch<React.SetStateAction<InvoiceHeaderInfo>>;
  matchedSupplierObject: Supplier | null;
  activeSupplierId: string;
  setActiveSupplierId: (id: string) => void;
  setActiveSupplierName: (name: string) => void;
  allSuppliers: Supplier[];
  onSupplierSelected?: (supplier: { id: string; name: string; rif?: string }) => void;
  onInvoiceHeaderDetected?: (header: InvoiceHeaderInfo) => void;
  onOpenCreateSupplier: () => void;
}

export const ScannerHeaderSection: React.FC<ScannerHeaderSectionProps> = ({
  headerInfo,
  setHeaderInfo,
  matchedSupplierObject,
  activeSupplierId,
  setActiveSupplierId,
  setActiveSupplierName,
  allSuppliers,
  onSupplierSelected,
  onInvoiceHeaderDetected,
  onOpenCreateSupplier,
}) => {
  return (
    <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/70">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-procarni-dark uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-procarni-primary" aria-hidden="true" />
            Datos Fiscales Detectados:
          </span>
          {matchedSupplierObject ? (
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold gap-1">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Proveedor Registrado
            </Badge>
          ) : (
            <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-bold gap-1">
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
              Proveedor No Registrado
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <SearchableSupplierSelectScanner
            selectedSupplierId={activeSupplierId}
            availableSuppliers={allSuppliers}
            onSelect={(supp) => {
              setActiveSupplierId(supp.id);
              setActiveSupplierName(supp.name);
              setHeaderInfo((prev) => ({
                ...prev,
                supplierName: supp.name,
                rif: supp.rif || prev.rif,
              }));
              onSupplierSelected?.({ id: supp.id, name: supp.name, rif: supp.rif });
            }}
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenCreateSupplier}
            className="h-9 text-xs font-semibold rounded-xl bg-white border-procarni-primary/30 text-procarni-primary hover:bg-procarni-primary hover:text-white transition-colors gap-1.5 shadow-sm"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            + Crear Proveedor
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 text-xs">
        <div className="col-span-3 sm:col-span-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
            Proveedor / Razón Social
          </label>
          <Input
            value={headerInfo.supplierName || ''}
            onChange={(e) => {
              const updated = { ...headerInfo, supplierName: e.target.value };
              setHeaderInfo(updated);
              onInvoiceHeaderDetected?.(updated);
            }}
            placeholder="Nombre del proveedor"
            className="h-9 text-xs font-semibold bg-white rounded-xl"
          />
        </div>

        <div className="col-span-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1 truncate">
            RIF Emisor
          </label>
          <Input
            value={headerInfo.rif || ''}
            onChange={(e) => {
              const updated = { ...headerInfo, rif: e.target.value.toUpperCase() };
              setHeaderInfo(updated);
              onInvoiceHeaderDetected?.(updated);
            }}
            placeholder="Ej: J-501415420"
            className="h-9 text-xs font-mono font-semibold bg-white rounded-xl"
          />
        </div>

        <div className="col-span-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1 truncate">
            N° Factura
          </label>
          <Input
            value={headerInfo.invoiceNumber || ''}
            onChange={(e) => {
              const updated = { ...headerInfo, invoiceNumber: e.target.value };
              setHeaderInfo(updated);
              onInvoiceHeaderDetected?.(updated);
            }}
            placeholder="Ej: 00005399"
            className="h-9 text-xs font-mono font-bold text-procarni-dark bg-white rounded-xl"
          />
        </div>

        <div className="col-span-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1 truncate">
            Fecha Emisión
          </label>
          <Input
            type="date"
            value={headerInfo.issueDate || ''}
            onChange={(e) => {
              const updated = { ...headerInfo, issueDate: e.target.value };
              setHeaderInfo(updated);
              onInvoiceHeaderDetected?.(updated);
            }}
            className="h-9 text-xs font-mono bg-white rounded-xl px-1.5 sm:px-3"
          />
        </div>
      </div>
    </div>
  );
};
