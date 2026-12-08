import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShieldCheck, CheckCheck } from 'lucide-react';
import { OrderItem, formatPaymentCurrency } from '@/utils/paymentExports';

interface PaymentSimulatedDialogsProps {
  isSimulatedDialogOpen: boolean;
  setIsSimulatedDialogOpen: (open: boolean) => void;
  selectedOrderForSimulated: OrderItem | null;
  simulatedNotes: string;
  setSimulatedNotes: (val: string) => void;
  isSubmittingSimulated: boolean;
  onExecuteSimulatedPayment: () => void;

  isBatchSimulatedDialogOpen: boolean;
  setIsBatchSimulatedDialogOpen: (open: boolean) => void;
  batchCount: number;
  batchSimulatedNotes: string;
  setBatchSimulatedNotes: (val: string) => void;
  isSubmittingBatch: boolean;
  onExecuteBatchSimulatedPayment: () => void;
}

export const PaymentSimulatedDialogs: React.FC<PaymentSimulatedDialogsProps> = ({
  isSimulatedDialogOpen,
  setIsSimulatedDialogOpen,
  selectedOrderForSimulated,
  simulatedNotes,
  setSimulatedNotes,
  isSubmittingSimulated,
  onExecuteSimulatedPayment,
  isBatchSimulatedDialogOpen,
  setIsBatchSimulatedDialogOpen,
  batchCount,
  batchSimulatedNotes,
  setBatchSimulatedNotes,
  isSubmittingBatch,
  onExecuteBatchSimulatedPayment,
}) => {
  return (
    <>
      {/* Admin Simulated Payment Dialog (Individual) */}
      <Dialog open={isSimulatedDialogOpen} onOpenChange={setIsSimulatedDialogOpen}>
        <DialogContent className="w-[95%] max-w-[480px] sm:w-full rounded-[2rem] p-6 border-none bg-white shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-amber-900 flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-amber-600 shrink-0" aria-hidden="true" />
              Pago Simulado Transitorio (Solo Admin)
            </DialogTitle>
          </DialogHeader>

          {selectedOrderForSimulated && (
            <div className="space-y-4 py-3">
              <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/60 space-y-2 text-xs">
                <div className="font-extrabold text-amber-950 flex justify-between">
                  <span>Documento:</span>
                  <span className="font-mono text-sm">{selectedOrderForSimulated.displayId}</span>
                </div>
                <div className="flex justify-between text-amber-900 font-medium">
                  <span>Proveedor:</span>
                  <span className="font-bold">{selectedOrderForSimulated.suppliers?.name || 'Desconocido'}</span>
                </div>
                <div className="flex justify-between text-amber-900 font-medium">
                  <span>Monto Total:</span>
                  <span className="font-bold font-mono">
                    {formatPaymentCurrency(selectedOrderForSimulated.totalAmount, selectedOrderForSimulated.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-amber-900 font-medium">
                  <span>Saldo Pendiente:</span>
                  <span className="font-extrabold font-mono text-procarni-primary">
                    {formatPaymentCurrency(
                      selectedOrderForSimulated.totalAmount - (selectedOrderForSimulated.paid_amount || 0),
                      selectedOrderForSimulated.currency
                    )}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sim-notes" className="text-[10px] uppercase tracking-wider font-extrabold text-gray-500">
                  Etiqueta / Observación para el Kardex
                </Label>
                <Input
                  id="sim-notes"
                  type="text"
                  value={simulatedNotes}
                  onChange={(e) => setSimulatedNotes(e.target.value)}
                  placeholder="[PAGO TRANSITORIO POR SISTEMA - MÓDULO CXP EN DESARROLLO]"
                  className="h-11 rounded-xl border-gray-200 text-xs font-semibold"
                />
                <p className="text-[11px] text-gray-400 font-medium italic">
                  Esta nota se registrará en el historial de transacciones para garantizar la trazabilidad cuando el
                  módulo CXP esté completado.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="mt-4 flex flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setIsSimulatedDialogOpen(false)}
              className="rounded-xl border-gray-200 font-bold h-11 w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              onClick={onExecuteSimulatedPayment}
              disabled={isSubmittingSimulated}
              className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold shadow-md hover:scale-[1.01] h-11 w-full sm:w-auto"
            >
              {isSubmittingSimulated ? 'Procesando...' : 'Confirmar Pago Simulado'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Batch Simulated Payment Dialog */}
      <Dialog open={isBatchSimulatedDialogOpen} onOpenChange={setIsBatchSimulatedDialogOpen}>
        <DialogContent className="w-[95%] max-w-[520px] sm:w-full rounded-[2rem] p-6 border-none bg-white shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-amber-900 flex items-center gap-2.5">
              <CheckCheck className="h-6 w-6 text-amber-600 shrink-0" aria-hidden="true" />
              Liquidación Masiva de Cuentas (Solo Admin)
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/60 space-y-2 text-xs">
              <p className="font-bold text-amber-950">
                Vas a procesar como Pago Simulado Transitorio un lote de {batchCount} órden(es) pendiente(s).
              </p>
              <p className="text-[11px] text-amber-900 font-medium leading-relaxed">
                Todas las órdenes seleccionadas cambiarán a estado <strong className="font-extrabold">Pagada</strong>{' '}
                (saldo 0) y sus movimientos quedarán archivados en el Kardex con la etiqueta de pago transitorio.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="batch-sim-notes" className="text-[10px] uppercase tracking-wider font-extrabold text-gray-500">
                Etiqueta / Observación Masiva para el Kardex
              </Label>
              <Input
                id="batch-sim-notes"
                type="text"
                value={batchSimulatedNotes}
                onChange={(e) => setBatchSimulatedNotes(e.target.value)}
                placeholder="[PAGO TRANSITORIO MASIVO POR SISTEMA - MÓDULO CXP EN DESARROLLO]"
                className="h-11 rounded-xl border-gray-200 text-xs font-semibold"
              />
            </div>
          </div>

          <DialogFooter className="mt-4 flex flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setIsBatchSimulatedDialogOpen(false)}
              className="rounded-xl border-gray-200 font-bold h-11 w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              onClick={onExecuteBatchSimulatedPayment}
              disabled={isSubmittingBatch}
              className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold shadow-md hover:scale-[1.01] h-11 w-full sm:w-auto"
            >
              {isSubmittingBatch ? 'Procesando Lote...' : `Ejecutar Liquidación Masiva (${batchCount})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
