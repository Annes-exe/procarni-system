import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { History, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { KardexRecord, formatPaymentCurrency } from '@/utils/paymentExports';

interface PaymentKardexTabProps {
  filteredKardex: KardexRecord[];
  isLoading: boolean;
  onExportXLSX: () => void;
  onExportPDF: () => void;
}

export const PaymentKardexTab: React.FC<PaymentKardexTabProps> = ({
  filteredKardex,
  isLoading,
  onExportXLSX,
  onExportPDF,
}) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-white/50 p-4 rounded-2xl border border-gray-100">
        <div>
          <h3 className="text-sm font-extrabold text-procarni-blue">Historial de Transacciones de Pago</h3>
          <p className="text-xs text-gray-500 font-medium font-mono">
            Libro auxiliar de abonos registrados en el sistema.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={onExportXLSX}
            variant="outline"
            size="sm"
            className="h-10 text-xs font-extrabold rounded-xl border-gray-200 bg-white hover:bg-slate-50 shadow-sm text-procarni-blue hover:text-procarni-primary"
          >
            Exportar Excel
          </Button>
          <Button
            onClick={onExportPDF}
            variant="outline"
            size="sm"
            className="h-10 text-xs font-extrabold rounded-xl border-gray-200 bg-white hover:bg-slate-50 shadow-sm text-procarni-blue hover:text-procarni-primary"
          >
            Exportar PDF
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-48 text-sm text-gray-500">
          <span className="animate-pulse font-medium">Cargando historial de pagos...</span>
        </div>
      ) : filteredKardex.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-gray-200 bg-white/50 rounded-[2rem] shadow-none flex flex-col items-center justify-center">
          <History className="h-10 w-10 text-gray-300 mb-3" aria-hidden="true" />
          <p className="text-gray-500 text-sm font-bold">
            No hay transacciones registradas con los filtros aplicados.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Stacked Cards for Mobile View */}
          <div className="space-y-4 md:hidden">
            {filteredKardex.map((tx) => (
              <Card
                key={tx.id}
                className="p-5 rounded-2xl border border-gray-200/60 shadow-sm bg-white/80 backdrop-blur-sm cursor-pointer hover:shadow-md transition-all active:scale-[0.99]"
                onClick={() =>
                  navigate(
                    tx.order_type === 'purchase_order'
                      ? `/purchase-orders/${tx.order_id}`
                      : `/service-orders/${tx.order_id}`
                  )
                }
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-mono text-xs font-black text-procarni-dark flex items-center gap-1 truncate min-w-0">
                    {tx.displayId}
                    <ArrowUpRight className="h-3.5 w-3.5 text-indigo-500 shrink-0" aria-hidden="true" />
                  </span>
                  <span className="text-[10px] text-gray-400 font-medium shrink-0">
                    {new Date(tx.payment_date).toLocaleDateString('es-VE')}
                  </span>
                </div>
                <h5 className="font-extrabold text-procarni-blue text-sm mb-3 truncate min-w-0">
                  {tx.supplierName}
                </h5>
                <div className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 mb-3">
                  <div className="min-w-0">
                    <span className="text-gray-400 block text-[9px] uppercase font-bold tracking-wider">Abonado</span>
                    <span className="text-emerald-600 font-black text-sm truncate block">
                      {formatPaymentCurrency(tx.amount, tx.currency)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-gray-400 block text-[9px] uppercase font-bold tracking-wider">
                      Equivalente
                    </span>
                    <span className="text-gray-700 font-extrabold text-sm truncate block">
                      {formatPaymentCurrency(tx.converted_amount, tx.orderCurrency)}
                    </span>
                  </div>
                </div>
                {tx.exchange_rate && (
                  <div className="text-[10px] text-gray-400 mb-2 italic">Tasa: @ {tx.exchange_rate.toFixed(4)}</div>
                )}
                <div className="pt-2 border-t border-dashed border-gray-100 flex justify-between items-center text-[10px] text-gray-500 font-bold">
                  <span>Progreso: {Math.round((tx.new_paid / tx.totalAmount) * 100)}%</span>
                  <span className="text-gray-400 font-medium font-mono">
                    {formatPaymentCurrency(tx.new_paid, tx.orderCurrency)} /{' '}
                    {formatPaymentCurrency(tx.totalAmount, tx.orderCurrency)}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          {/* Table view for Desktop / Tablet View */}
          <div className="hidden md:block overflow-hidden">
            <Card className="border-none bg-white/70 backdrop-blur-xl shadow-2xl shadow-gray-200/50 ring-1 ring-white p-6 rounded-[2rem]">
              <div tabIndex={0} role="region" aria-label="Tabla de transacciones de pago" className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                        Fecha
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                        Documento
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                        Proveedor
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                        Monto Transacción
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                        Conversión
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                        Monto Acreditado
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                        Observaciones / Notas
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 text-right">
                        Progreso de Pago
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredKardex.map((tx) => (
                      <TableRow
                        key={tx.id}
                        className="hover:bg-blue-50/20 py-4 transition-colors cursor-pointer group/row"
                        onClick={() =>
                          navigate(
                            tx.order_type === 'purchase_order'
                              ? `/purchase-orders/${tx.order_id}`
                              : `/service-orders/${tx.order_id}`
                          )
                        }
                      >
                        <TableCell className="text-xs text-gray-500 font-medium">
                          {new Date(tx.payment_date).toLocaleString('es-VE')}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-bold text-procarni-dark">
                          <span className="flex items-center gap-1 truncate min-w-0">
                            {tx.displayId}
                            <ArrowUpRight
                              className="h-3 w-3 text-indigo-500 opacity-0 group-hover/row:opacity-100 transition-opacity"
                              aria-hidden="true"
                            />
                          </span>
                        </TableCell>
                        <TableCell className="text-xs font-extrabold text-procarni-blue truncate min-w-0 max-w-[200px]">
                          {tx.supplierName}
                        </TableCell>
                        <TableCell className="text-xs font-extrabold text-emerald-600">
                          {formatPaymentCurrency(tx.amount, tx.currency)}
                        </TableCell>
                        <TableCell className="text-xs text-gray-500">
                          {tx.exchange_rate ? `@ ${tx.exchange_rate.toFixed(4)}` : 'N/A'}
                        </TableCell>
                        <TableCell className="text-xs font-bold text-gray-700">
                          {formatPaymentCurrency(tx.converted_amount, tx.orderCurrency)}
                        </TableCell>
                        <TableCell className="text-xs text-gray-600 max-w-[250px] truncate">
                          {tx.notes && (tx.notes.includes('PAGO TRANSITORIO') || tx.notes.includes('PAGO SIMULADO')) ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-extrabold rounded-md bg-amber-100 text-amber-900 border border-amber-200 uppercase tracking-wider truncate">
                              <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                              {tx.notes}
                            </span>
                          ) : (
                            <span>{tx.notes || '-'}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-[11px] font-bold text-gray-600">
                              {Math.round((tx.new_paid / tx.totalAmount) * 100)}%
                            </span>
                            <span className="text-[9px] text-gray-400 font-medium font-mono">
                              ({formatPaymentCurrency(tx.new_paid, tx.orderCurrency)} /{' '}
                              {formatPaymentCurrency(tx.totalAmount, tx.orderCurrency)})
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
