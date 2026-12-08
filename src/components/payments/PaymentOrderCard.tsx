import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Calendar,
  Clock,
  DollarSign,
  ArrowRight,
  PlusCircle,
  ShieldCheck,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PDFDownloadButton from '@/components/PDFDownloadButton';
import { cn } from '@/lib/utils';
import { OrderItem, formatPaymentCurrency } from '@/utils/paymentExports';

interface PaymentOrderCardProps {
  order: OrderItem;
  isAdmin: boolean;
  isSelectedForBatch: boolean;
  onToggleSelectForBatch: (id: string, e?: React.MouseEvent) => void;
  onOpenAbonoDialog: (order: OrderItem, e: React.MouseEvent) => void;
  onOpenSimulatedDialog: (order: OrderItem, e: React.MouseEvent) => void;
}

export const PaymentOrderCard: React.FC<PaymentOrderCardProps> = ({
  order,
  isAdmin,
  isSelectedForBatch,
  onToggleSelectForBatch,
  onOpenAbonoDialog,
  onOpenSimulatedDialog,
}) => {
  const navigate = useNavigate();

  const issueDateObj = new Date(order.issue_date || '');
  const creditDaysVal = order.credit_days || 0;
  const dueDateVal = issueDateObj.getTime() + creditDaysVal * 24 * 60 * 60 * 1000;
  const daysLeft = Math.ceil((dueDateVal - new Date().getTime()) / (1000 * 60 * 60 * 24));

  let urgencyColor = 'border-gray-150 bg-white shadow-sm ring-1 ring-gray-100/50';
  let badgeText = '';
  let badgeColor = 'bg-gray-100 text-gray-700';

  if (order.status === 'Paid') {
    urgencyColor = 'border-green-200 bg-green-50/45 shadow-sm ring-1 ring-green-200/55';
    badgeText = 'Pagada';
    badgeColor = 'bg-green-100 text-green-700 font-extrabold';
  } else if (daysLeft < 0) {
    urgencyColor = 'border-red-200 bg-red-50/45 shadow-sm ring-1 ring-red-200/55';
    badgeText = `Vencido hace ${Math.abs(daysLeft)} días`;
    badgeColor = 'bg-red-100 text-red-700 font-extrabold';
  } else if (daysLeft === 0) {
    urgencyColor = 'border-amber-200 bg-amber-50/45 shadow-sm ring-1 ring-amber-200/55';
    badgeText = 'Vence hoy';
    badgeColor = 'bg-amber-100 text-amber-700 font-extrabold';
  } else if (daysLeft <= 3) {
    urgencyColor = 'border-orange-200 bg-orange-50/45 shadow-sm ring-1 ring-orange-200/55';
    badgeText = `Vence en ${daysLeft} días`;
    badgeColor = 'bg-orange-100 text-orange-700 font-extrabold';
  } else {
    badgeText = `Quedan ${daysLeft} días`;
    badgeColor = 'bg-indigo-100 text-indigo-700 font-extrabold';
  }

  const typeLabel = order.type === 'purchase_order' ? 'Compra' : 'Servicio';
  const typeColor =
    order.type === 'purchase_order'
      ? 'bg-procarni-primary/10 text-procarni-primary border border-procarni-primary/20'
      : 'bg-procarni-blue/10 text-procarni-blue border border-procarni-blue/20';

  const paidAmt = order.paid_amount || 0;
  const progressPercent = Math.min(100, Math.max(0, Math.round((paidAmt / order.totalAmount) * 100)));

  return (
    <Card
      className={cn(
        'group relative p-6 border rounded-[1.75rem] transition-all duration-300 hover:shadow-lg flex flex-col justify-between min-h-[300px]',
        urgencyColor,
        isSelectedForBatch && 'ring-2 ring-amber-500 bg-amber-50/20'
      )}
    >
      <div>
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-2 min-w-0">
            {isAdmin && order.status !== 'Paid' && (
              <button
                type="button"
                onClick={(e) => onToggleSelectForBatch(order.id, e)}
                className="text-amber-600 hover:text-amber-800 transition-colors p-0.5"
                aria-label={`Seleccionar orden ${order.displayId} para pago simulado en lote`}
                title="Seleccionar para pago simulado en lote"
              >
                {isSelectedForBatch ? (
                  <CheckSquare className="h-5 w-5 text-amber-600 fill-amber-100" aria-hidden="true" />
                ) : (
                  <Square className="h-5 w-5 text-gray-300 hover:text-amber-500" aria-hidden="true" />
                )}
              </button>
            )}
            <div className="flex flex-col gap-1.5 min-w-0">
              <span className="font-mono text-sm font-black text-procarni-dark leading-none truncate">
                {order.displayId}
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 text-[9px] font-bold rounded-md uppercase tracking-wider text-center w-fit',
                  typeColor
                )}
              >
                {typeLabel}
              </span>
            </div>
          </div>
          <span
            className={cn(
              'px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider shrink-0',
              badgeColor
            )}
          >
            {badgeText}
          </span>
        </div>

        <h4 className="font-extrabold text-procarni-blue text-base mb-2 group-hover:text-procarni-primary transition-colors line-clamp-1 truncate min-w-0">
          {order.suppliers?.name || 'Proveedor Desconocido'}
        </h4>

        <div className="space-y-1.5 text-xs text-gray-500 mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Emitido: {new Date(order.issue_date || '').toLocaleDateString('es-VE')}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Plazo: {order.credit_days} días crédito</span>
          </div>
          <div className="flex items-center gap-2 text-procarni-dark font-extrabold">
            <DollarSign className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Total: {formatPaymentCurrency(order.totalAmount, order.currency)}</span>
          </div>
        </div>

        {/* Abonos Progress Bar */}
        <div className="space-y-1.5 bg-gray-50/50 p-3 rounded-2xl border border-gray-100">
          <div className="flex justify-between text-[11px] font-bold text-gray-500">
            <span>Abonado: {formatPaymentCurrency(paidAmt, order.currency)}</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="w-full bg-gray-200/70 rounded-full h-2 overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                order.status === 'Paid' ? 'bg-green-500' : 'bg-procarni-primary'
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="text-[10px] text-right text-gray-400 font-medium italic">
            Pendiente: {formatPaymentCurrency(order.totalAmount - paidAmt, order.currency)}
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-gray-100/80 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              navigate(
                order.type === 'purchase_order' ? `/purchase-orders/${order.id}` : `/service-orders/${order.id}`
              )
            }
            className="flex items-center gap-1 px-2 py-1.5 text-xs font-bold text-procarni-blue hover:text-procarni-primary hover:bg-slate-50 rounded-xl transition-all h-10 shrink-0 justify-center"
          >
            Ver <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            {order.status !== 'Paid' && (
              <Button
                onClick={(e) => onOpenAbonoDialog(order, e)}
                size="sm"
                variant="outline"
                className="h-10 text-xs font-extrabold rounded-xl bg-procarni-primary/5 hover:bg-procarni-primary hover:text-white border-procarni-primary/10 hover:border-transparent text-procarni-primary shadow-sm hover:scale-[1.02] transition-all px-2.5"
              >
                <PlusCircle className="h-3.5 w-3.5 mr-1 shrink-0" aria-hidden="true" />
                Abonar
              </Button>
            )}

            {isAdmin && order.status !== 'Paid' && (
              <Button
                onClick={(e) => onOpenSimulatedDialog(order, e)}
                size="sm"
                variant="outline"
                title="Marcar como Pago Simulado Transitorio (Solo Admin)"
                className="h-10 text-xs font-extrabold rounded-xl bg-amber-50 hover:bg-amber-600 hover:text-white border-amber-200 text-amber-800 shadow-sm hover:scale-[1.02] transition-all px-2.5"
              >
                <ShieldCheck className="h-3.5 w-3.5 mr-1 shrink-0" aria-hidden="true" />
                Pago Simulado
              </Button>
            )}

            <PDFDownloadButton
              orderId={order.id}
              fileNameGenerator={() => {
                const cleanSupplier = (order.suppliers?.name || 'Proveedor')
                  .replace(/[^a-zA-Z0-9]/g, '_')
                  .substring(0, 20);
                return `${order.displayId}_${cleanSupplier}.pdf`;
              }}
              endpoint={order.type === 'purchase_order' ? 'generate-po-pdf' : 'generate-so-pdf'}
              label="PDF"
              size="sm"
              variant="outline"
              className="h-10 text-xs font-extrabold rounded-xl border-gray-200/85 hover:border-procarni-primary/30 hover:text-procarni-primary shadow-sm hover:scale-[1.02] transition-all px-3"
            />
          </div>
        </div>
      </div>
    </Card>
  );
};
