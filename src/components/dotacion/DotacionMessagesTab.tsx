import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Info, Building2, Package, Check, Copy } from 'lucide-react';
import { DotacionCalculationResult } from '@/types/dotacion';

interface DotacionMessagesTabProps {
  result: DotacionCalculationResult;
  copiedKey: string | null;
  onCopyText: (text: string, label: string, key: string) => void;
}

export const DotacionMessagesTab: React.FC<DotacionMessagesTabProps> = ({
  result,
  copiedKey,
  onCopyText,
}) => {
  return (
    <div className="space-y-6">
      <div className="p-4 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs text-amber-900 space-y-1">
          <span className="font-bold block">Formato listo para WhatsApp y Órdenes de Pedido</span>
          <p>
            Los siguientes bloques de texto reflejan con exactitud los bultos finales calculados y ajustados para ser
            enviados al departamento de compras o a los proveedores.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mensaje Montano Antilia */}
        <Card className="bg-white border-slate-200 shadow-sm rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-4 bg-emerald-50/60 border-b border-emerald-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-procarni-secondary" aria-hidden="true" />
                <h4 className="text-xs font-bold text-procarni-secondary uppercase tracking-wider">
                  Mensaje: Montano Antilia
                </h4>
              </div>
              <Badge variant="outline" className="text-[10px] text-emerald-800 border-emerald-300">
                {result.ma.totalBultos} bultos
              </Badge>
            </div>
            <div className="p-4">
              <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs whitespace-pre-wrap leading-relaxed shadow-inner">
                {result.formattedMessages.maMessage}
              </pre>
            </div>
          </div>
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
            <Button
              size="sm"
              onClick={() => onCopyText(result.formattedMessages.maMessage, 'Mensaje Montano Antilia', 'ma')}
              className="w-full sm:w-auto h-11 sm:h-9 text-xs font-semibold bg-procarni-secondary hover:bg-[#0b4606] text-white"
            >
              {copiedKey === 'ma' ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                  Copiar Mensaje
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Mensaje Productos Cárnicos */}
        <Card className="bg-white border-slate-200 shadow-sm rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-4 bg-blue-50/60 border-b border-blue-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-procarni-blue" aria-hidden="true" />
                <h4 className="text-xs font-bold text-procarni-blue uppercase tracking-wider">
                  Mensaje: Productos Cárnicos
                </h4>
              </div>
              <Badge variant="outline" className="text-[10px] text-blue-800 border-blue-300">
                {result.pc.totalBultos} bultos
              </Badge>
            </div>
            <div className="p-4">
              <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs whitespace-pre-wrap leading-relaxed shadow-inner">
                {result.formattedMessages.pcMessage}
              </pre>
            </div>
          </div>
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
            <Button
              size="sm"
              onClick={() => onCopyText(result.formattedMessages.pcMessage, 'Mensaje Productos Cárnicos', 'pc')}
              className="w-full sm:w-auto h-11 sm:h-9 text-xs font-semibold bg-procarni-blue hover:bg-[#141f38] text-white"
            >
              {copiedKey === 'pc' ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                  Copiar Mensaje
                </>
              )}
            </Button>
          </div>
        </Card>
      </div>

      {/* Mensaje Consolidado Global */}
      <Card className="bg-white border-slate-200 shadow-sm rounded-2xl overflow-hidden">
        <div className="p-4 bg-red-50/60 border-b border-red-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-procarni-primary" aria-hidden="true" />
            <h4 className="text-xs font-bold text-procarni-primary uppercase tracking-wider">
              Mensaje: Total Global Consolidado
            </h4>
          </div>
          <Badge variant="outline" className="text-[10px] text-red-800 border-red-300">
            {result.totalGlobalBultos} bultos a comprar
          </Badge>
        </div>
        <div className="p-4">
          <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs whitespace-pre-wrap leading-relaxed shadow-inner">
            {result.formattedMessages.globalMessage}
          </pre>
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <Button
            size="sm"
            onClick={() => onCopyText(result.formattedMessages.globalMessage, 'Mensaje Consolidado Global', 'global')}
            className="w-full sm:w-auto h-11 sm:h-9 text-xs font-semibold bg-procarni-primary hover:bg-[#6e0808] text-white"
          >
            {copiedKey === 'global' ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                Copiar Mensaje Consolidado
              </>
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
};
