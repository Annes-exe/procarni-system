import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileSpreadsheet, AlertCircle } from 'lucide-react';
import { OrderItem, formatPaymentCurrency } from '@/utils/paymentExports';

interface PaymentPrepagoReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prepagoSort: string;
  setPrepagoSort: (val: string) => void;
  prepagoSupplier: string;
  setPrepagoSupplier: (val: string) => void;
  prepagoStartDate: string;
  setPrepagoStartDate: (val: string) => void;
  prepagoEndDate: string;
  setPrepagoEndDate: (val: string) => void;
  prepagoSearchFact: string;
  setPrepagoSearchFact: (val: string) => void;
  pendingOrders: OrderItem[];
  processedPrepagoOrders: OrderItem[];
  onExportXLSX: () => void;
  onExportPDF: () => void;
}

export const PaymentPrepagoReportDialog: React.FC<PaymentPrepagoReportDialogProps> = ({
  open,
  onOpenChange,
  prepagoSort,
  setPrepagoSort,
  prepagoSupplier,
  setPrepagoSupplier,
  prepagoStartDate,
  setPrepagoStartDate,
  prepagoEndDate,
  setPrepagoEndDate,
  prepagoSearchFact,
  setPrepagoSearchFact,
  pendingOrders,
  processedPrepagoOrders,
  onExportXLSX,
  onExportPDF,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl w-[95vw] h-[90vh] flex flex-col rounded-[2rem] p-6 border-none bg-white shadow-2xl overflow-hidden">
        <DialogHeader className="flex flex-row items-center justify-between border-b pb-4 shrink-0">
          <DialogTitle className="text-2xl font-black text-procarni-blue flex items-center gap-2.5">
            <FileSpreadsheet className="h-6 w-6 text-procarni-primary" aria-hidden="true" />
            Reporte de Cuentas por Pagar
          </DialogTitle>
        </DialogHeader>

        {/* Modal Filter and Action Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 py-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100/60 mt-4 shrink-0">
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400">
              Filtrar por Criterio
            </Label>
            <Select value={prepagoSort} onValueChange={setPrepagoSort}>
              <SelectTrigger aria-label="Filtrar por criterio" className="h-10 bg-white border-gray-200 rounded-xl text-xs font-bold text-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-gray-200">
                <SelectItem value="all" className="text-xs font-medium">
                  Todas
                </SelectItem>
                <SelectItem value="urgency" className="text-xs font-medium">
                  Más urgentes
                </SelectItem>
                <SelectItem value="amount_desc" className="text-xs font-medium">
                  Montos más altos
                </SelectItem>
                <SelectItem value="number_asc" className="text-xs font-medium">
                  Número Orden (Asc)
                </SelectItem>
                <SelectItem value="number_desc" className="text-xs font-medium">
                  Número Orden (Desc)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400">Proveedor</Label>
            <Select value={prepagoSupplier} onValueChange={setPrepagoSupplier}>
              <SelectTrigger aria-label="Filtrar por proveedor" className="h-10 bg-white border-gray-200 rounded-xl text-xs font-bold text-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-gray-200">
                <SelectItem value="all" className="text-xs font-medium">
                  Todos
                </SelectItem>
                {Array.from(new Set(pendingOrders.map((o) => o.suppliers?.name).filter(Boolean))).map((name) => (
                  <SelectItem key={name} value={name || ''} className="text-xs font-medium">
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="prepago-start" className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400">
              Desde (Emisión)
            </Label>
            <Input
              id="prepago-start"
              type="date"
              value={prepagoStartDate}
              onChange={(e) => setPrepagoStartDate(e.target.value)}
              className="h-10 bg-white border-gray-200 rounded-xl text-xs font-semibold text-gray-600"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="prepago-end" className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400">
              Hasta (Emisión)
            </Label>
            <Input
              id="prepago-end"
              type="date"
              value={prepagoEndDate}
              onChange={(e) => setPrepagoEndDate(e.target.value)}
              className="h-10 bg-white border-gray-200 rounded-xl text-xs font-semibold text-gray-600"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="prepago-fact" className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400 flex items-center gap-1">
              Factura / Entrega{' '}
              <span className="text-[8px] bg-amber-100 text-amber-800 px-1 py-0.2 rounded font-normal lowercase tracking-normal">
                pendiente
              </span>
            </Label>
            <Input
              id="prepago-fact"
              type="text"
              placeholder="Nro Factura / Nota..."
              value={prepagoSearchFact}
              onChange={(e) => setPrepagoSearchFact(e.target.value)}
              className="h-10 bg-white border-gray-200 rounded-xl text-xs font-semibold text-gray-600 focus:ring-procarni-primary/20"
            />
          </div>

          <div className="flex items-end gap-2">
            <Button
              onClick={onExportXLSX}
              variant="outline"
              size="sm"
              className="h-10 flex-1 text-[11px] font-extrabold rounded-xl border-gray-200 bg-white hover:bg-slate-50 shadow-sm text-procarni-blue hover:text-procarni-primary"
            >
              Excel
            </Button>
            <Button
              onClick={onExportPDF}
              variant="outline"
              size="sm"
              className="h-10 flex-1 text-[11px] font-extrabold rounded-xl border-gray-200 bg-white hover:bg-slate-50 shadow-sm text-procarni-blue hover:text-procarni-primary"
            >
              PDF
            </Button>
          </div>
        </div>

        {/* Table Container */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Tabla de reporte prepago"
          className="flex-1 overflow-y-auto min-h-0 border border-gray-150 rounded-2xl my-4 bg-white"
        >
          {processedPrepagoOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center text-gray-400">
              <AlertCircle className="h-12 w-12 text-gray-200 mb-3" aria-hidden="true" />
              <p className="font-bold text-sm">
                No se encontraron cuentas pendientes que coincidan con los filtros.
              </p>
            </div>
          ) : (
            <Table className="relative">
              <TableHeader className="sticky top-0 bg-slate-50 z-10 border-b">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                    Fecha
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                    Fact Nº
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                    Descripción / Orden / Proveedor
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 text-right">
                    Base ($)
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 text-right">
                    75% IVA ($)
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 text-right">
                    25% IVA ($)
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 text-right">
                    Total $
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                    Fecha Tope
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {processedPrepagoOrders.map((order) => {
                  const issueDateObj = new Date(order.issue_date || order.created_at || '');
                  const creditDaysVal = order.credit_days || 0;
                  const dueDateVal = new Date(issueDateObj.getTime() + creditDaysVal * 24 * 60 * 60 * 1000);

                  const rate = order.currency === 'VES' && order.exchange_rate ? order.exchange_rate : 1;
                  const baseUSD = order.baseImponible / rate;
                  const ivaUSD = order.montoIVA / rate;
                  const totalUSD = order.totalAmount / rate;

                  return (
                    <TableRow key={order.id} className="hover:bg-blue-50/10 transition-colors">
                      <TableCell className="text-xs text-gray-500 font-medium">
                        {issueDateObj.toLocaleDateString('es-VE')}
                      </TableCell>
                      <TableCell className="text-xs text-gray-400 font-medium font-mono">-</TableCell>
                      <TableCell className="text-xs">
                        <div className="font-extrabold text-procarni-blue">
                          {order.suppliers?.name || 'Desconocido'}
                        </div>
                        <div className="flex gap-2 text-[10px] text-gray-400 font-mono mt-0.5">
                          <span>{order.displayId}</span>
                          {order.observations && <span>• {order.observations}</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono font-medium text-gray-600">
                        ${baseUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono font-medium text-gray-600">
                        $
                        {(ivaUSD * 0.75).toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono font-medium text-gray-600">
                        $
                        {(ivaUSD * 0.25).toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono font-extrabold text-procarni-blue">
                        ${totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-xs font-bold text-procarni-primary">
                        {dueDateVal.toLocaleDateString('es-VE')}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Sums and Currency Summary (Bottom Bar) */}
        <div className="border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-6 items-center shrink-0">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-wrap gap-x-8 gap-y-2 text-xs font-black text-procarni-blue">
            <div className="uppercase text-[9px] tracking-wider text-gray-400 w-full mb-1">
              Total de cada columna (USD):
            </div>
            <div>
              Base:{' '}
              <span className="font-mono text-procarni-primary">
                $
                {processedPrepagoOrders
                  .reduce(
                    (sum, o) => sum + o.baseImponible / (o.currency === 'VES' && o.exchange_rate ? o.exchange_rate : 1),
                    0
                  )
                  .toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div>
              75% IVA:{' '}
              <span className="font-mono text-procarni-primary">
                $
                {processedPrepagoOrders
                  .reduce(
                    (sum, o) =>
                      sum + (o.montoIVA / (o.currency === 'VES' && o.exchange_rate ? o.exchange_rate : 1)) * 0.75,
                    0
                  )
                  .toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div>
              25% IVA:{' '}
              <span className="font-mono text-procarni-primary">
                $
                {processedPrepagoOrders
                  .reduce(
                    (sum, o) =>
                      sum + (o.montoIVA / (o.currency === 'VES' && o.exchange_rate ? o.exchange_rate : 1)) * 0.25,
                    0
                  )
                  .toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div>
              Total:{' '}
              <span className="font-mono text-emerald-600">
                $
                {processedPrepagoOrders
                  .reduce(
                    (sum, o) => sum + o.totalAmount / (o.currency === 'VES' && o.exchange_rate ? o.exchange_rate : 1),
                    0
                  )
                  .toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-3 text-xs">
            {['USD', 'VES', 'EUR'].map((curr) => {
              const pendingSum = processedPrepagoOrders
                .filter((o) => o.currency === curr)
                .reduce((sum, o) => sum + (o.totalAmount - (o.paid_amount || 0)), 0);

              if (pendingSum <= 0) return null;
              return (
                <div key={curr} className="bg-blue-50/50 border border-blue-100 rounded-xl px-3 py-2 text-right">
                  <span className="text-[10px] text-gray-400 block uppercase font-bold tracking-wider">
                    Saldo Pendiente {curr}
                  </span>
                  <span className="font-mono font-bold text-procarni-blue">
                    {formatPaymentCurrency(pendingSum, curr)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <DialogFooter className="mt-4 pt-2 border-t shrink-0">
          <Button onClick={() => onOpenChange(false)} className="rounded-xl border-gray-200 font-bold h-11 w-full sm:w-auto">
            Cerrar Reporte
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
