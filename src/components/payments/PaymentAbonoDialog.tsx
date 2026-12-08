import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrendingUp } from 'lucide-react';
import { OrderItem, formatPaymentCurrency } from '@/utils/paymentExports';

interface PaymentAbonoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedOrder: OrderItem | null;
  abonoCurrency: 'USD' | 'VES' | 'EUR';
  setAbonoCurrency: (val: 'USD' | 'VES' | 'EUR') => void;
  abonoAmount: string;
  setAbonoAmount: (val: string) => void;
  abonoExchangeRate: string;
  setAbonoExchangeRate: (val: string) => void;
  orderCurrencyDailyRate: number | null;
  convertedAbonoPreview: string | null;
  isSubmitting: boolean;
  onSubmit: () => void;
}

export const PaymentAbonoDialog: React.FC<PaymentAbonoDialogProps> = ({
  open,
  onOpenChange,
  selectedOrder,
  abonoCurrency,
  setAbonoCurrency,
  abonoAmount,
  setAbonoAmount,
  abonoExchangeRate,
  setAbonoExchangeRate,
  orderCurrencyDailyRate,
  convertedAbonoPreview,
  isSubmitting,
  onSubmit,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95%] max-w-[425px] sm:w-full rounded-[2rem] p-6 border-none bg-white shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-procarni-blue flex items-center gap-2.5">
            <TrendingUp className="h-5 w-5 text-procarni-primary shrink-0" aria-hidden="true" />
            Registrar Abono / Pago Parcial
          </DialogTitle>
        </DialogHeader>

        {selectedOrder && (
          <div className="space-y-5 pt-3">
            <div className="bg-slate-50 p-4 rounded-2xl space-y-2 text-xs border border-slate-100">
              <div className="flex justify-between font-mono font-bold text-procarni-dark">
                <span>Orden:</span>
                <span className="truncate max-w-[150px]">{selectedOrder.displayId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">Proveedor:</span>
                <span className="font-extrabold text-procarni-blue truncate max-w-[200px]">
                  {selectedOrder.suppliers?.name || 'Desconocido'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">Monto Total:</span>
                <span className="font-extrabold">
                  {formatPaymentCurrency(selectedOrder.totalAmount, selectedOrder.currency)}
                </span>
              </div>
              <div className="flex justify-between text-green-700 font-bold bg-green-50/50 p-1.5 rounded-lg">
                <span>Abonado actualmente:</span>
                <span>{formatPaymentCurrency(selectedOrder.paid_amount || 0, selectedOrder.currency)}</span>
              </div>
              <div className="flex flex-col text-procarni-primary font-bold bg-red-50/50 p-1.5 rounded-lg">
                <div className="flex justify-between">
                  <span>Saldo Pendiente:</span>
                  <span>
                    {formatPaymentCurrency(
                      selectedOrder.totalAmount - (selectedOrder.paid_amount || 0),
                      selectedOrder.currency
                    )}
                  </span>
                </div>
                {selectedOrder.currency !== 'VES' && orderCurrencyDailyRate && (
                  <div className="flex justify-between text-[10px] text-red-900/80 font-bold border-t border-red-200/50 mt-1 pt-1 italic">
                    <span>Ref. en VES (Tasa hoy):</span>
                    <span>
                      {formatPaymentCurrency(
                        (selectedOrder.totalAmount - (selectedOrder.paid_amount || 0)) * orderCurrencyDailyRate,
                        'VES'
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-wider font-extrabold text-gray-500">
                    Moneda de Pago
                  </Label>
                  <Select value={abonoCurrency} onValueChange={(val: 'USD' | 'VES' | 'EUR') => setAbonoCurrency(val)}>
                    <SelectTrigger aria-label="Moneda de Pago" className="h-11 rounded-xl border-gray-200">
                      <SelectValue placeholder="Moneda" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="USD">Dólares (USD)</SelectItem>
                      <SelectItem value="VES">Bolívares (VES)</SelectItem>
                      <SelectItem value="EUR">Euros (EUR)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="abono-amount" className="text-[10px] uppercase tracking-wider font-extrabold text-gray-500">
                    Monto del Abono ({abonoCurrency})
                  </Label>
                  <Input
                    id="abono-amount"
                    type="number"
                    value={abonoAmount}
                    onChange={(e) => setAbonoAmount(e.target.value)}
                    placeholder="0.00"
                    className="h-11 rounded-xl border-gray-200"
                    min="0.01"
                    step="0.01"
                  />
                </div>
              </div>

              {selectedOrder.currency !== abonoCurrency && (
                <div className="space-y-3 bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100/50 text-xs">
                  <div className="flex justify-between items-center gap-2">
                    <Label htmlFor="abono-rate" className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-700">
                      Tasa de Cambio
                    </Label>
                    <Input
                      id="abono-rate"
                      type="number"
                      value={abonoExchangeRate}
                      onChange={(e) => setAbonoExchangeRate(e.target.value)}
                      placeholder="Tasa de cambio"
                      className="h-9 w-28 text-xs text-right rounded-lg bg-white border-gray-200"
                      step="0.0001"
                    />
                  </div>
                  {convertedAbonoPreview && (
                    <div className="flex justify-between items-center pt-2 border-t border-indigo-100/30 text-indigo-950 font-bold">
                      <span>Equivalente en moneda de la orden:</span>
                      <span>{convertedAbonoPreview}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="mt-6 flex flex-col-reverse sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border-gray-200 font-bold h-11 w-full sm:w-auto"
          >
            Cancelar
          </Button>
          <Button
            onClick={onSubmit}
            disabled={isSubmitting}
            className="rounded-xl bg-procarni-primary hover:bg-red-950 text-white font-extrabold shadow-md hover:scale-[1.01] h-11 w-full sm:w-auto"
          >
            {isSubmitting ? 'Registrando...' : 'Registrar Abono'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
