import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Archive, RefreshCw, RotateCcw, Download, Trash2, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';
import { DotacionSnapshot } from '@/types/dotacion';
import { generateDotacionPDF } from '@/utils/dotacionPdfGenerator';

interface DotacionHistoryTabProps {
  snapshots: DotacionSnapshot[];
  activeSnapshotId?: string;
  onRefresh: () => void;
  onLoadSnapshot: (s: DotacionSnapshot) => void;
  onDeleteSnapshot: (id: string, name: string) => void;
}

export const DotacionHistoryTab: React.FC<DotacionHistoryTabProps> = ({
  snapshots,
  activeSnapshotId,
  onRefresh,
  onLoadSnapshot,
  onDeleteSnapshot,
}) => {
  const navigate = useNavigate();

  return (
    <Card className="bg-white border-slate-200 shadow-sm rounded-2xl overflow-hidden">
      <div className="p-4 bg-slate-50/60 border-b border-slate-200/80 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-procarni-dark">
            Historial de Snapshots y Cálculos Guardados
          </h3>
          <p className="text-xs text-slate-500">
            Registros históricos de dotación mensual por quincena con sus Órdenes de Compra vinculadas.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          className="h-10 sm:h-8 text-xs text-slate-600 shrink-0"
        >
          <RefreshCw className="w-3 h-3 mr-1.5" aria-hidden="true" />
          Actualizar
        </Button>
      </div>

      {snapshots.length === 0 ? (
        <div className="p-8 text-center space-y-3">
          <Archive className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
          <p className="text-xs font-semibold text-slate-600">No hay snapshots guardados aún.</p>
          <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
            Guarda un snapshot del cálculo actual utilizando el botón &quot;Guardar Snapshot&quot; en la parte superior
            para consultar o auditar en el futuro.
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE STACKED SNAPSHOT CARDS (< md) */}
          <div className="block md:hidden p-2.5 sm:p-4 space-y-2.5 sm:space-y-3">
            {snapshots.map((s) => (
              <div
                key={s.id}
                className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl border space-y-2.5 transition-colors ${
                  activeSnapshotId === s.id
                    ? 'bg-blue-50/60 border-blue-300 ring-1 ring-blue-400/30'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activeSnapshotId === s.id && (
                        <Badge className="bg-blue-600 text-white text-[8px] sm:text-[9px] px-1.5 py-0 shrink-0">
                          Activo
                        </Badge>
                      )}
                      <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">{s.name}</span>
                    </div>
                    <span className="text-[10px] sm:text-[11px] text-slate-400 font-mono block mt-0.5">
                      PC: {s.employeesPC} | MA: {s.employeesMA} combos
                    </span>
                  </div>
                  <Badge className="bg-procarni-primary text-white font-mono text-[11px] sm:text-xs shrink-0">
                    {s.result.totalGlobalBultos} bultos
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-xs py-1.5 px-2.5 bg-slate-50 rounded-lg">
                  <div>
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 block">Guardado</span>
                    <span className="font-mono text-slate-700 text-[11px] sm:text-xs">
                      {format(new Date(s.createdAt), 'dd/MM/yy HH:mm', { locale: es })}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 block">Nómina</span>
                    <span className="font-mono text-slate-700 text-[11px] sm:text-xs">{s.totalEmployees} colab.</span>
                  </div>
                  <div>
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 block">Creador</span>
                    <span className="text-slate-700 truncate block text-[11px] sm:text-xs">{s.createdBy}</span>
                  </div>
                  <div>
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 block">Órdenes OC</span>
                    {s.generatedPurchaseOrders && s.generatedPurchaseOrders.length > 0 ? (
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {s.generatedPurchaseOrders.map((po, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => navigate(`/purchase-orders/${po.orderId}`)}
                            className="inline-flex items-center gap-1 text-[10px] text-procarni-blue hover:underline font-mono"
                          >
                            <span>OC {po.sequenceNumber || po.orderId.slice(0, 5)}</span>
                            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic text-[10px] sm:text-[11px]">Ninguna</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 pt-1 border-t border-slate-100">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onLoadSnapshot(s)}
                    className="h-9 text-xs text-procarni-blue hover:bg-blue-50 font-semibold flex-1 border-blue-200"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                    Cargar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateDotacionPDF(s.result, s.createdBy)}
                    className="h-9 text-xs text-procarni-primary hover:bg-red-50 font-semibold flex-1 border-red-200"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                    PDF
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDeleteSnapshot(s.id, s.name)}
                    aria-label={`Eliminar snapshot ${s.name}`}
                    className="h-9 text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 px-2.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* DESKTOP TABLE (>= md) */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Historial de Snapshots"
            className="hidden md:block overflow-x-auto"
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500">
                  <TableHead>Nombre / Período</TableHead>
                  <TableHead className="text-center">Fecha Guardado</TableHead>
                  <TableHead className="text-center">Nómina (Combos)</TableHead>
                  <TableHead className="text-center">Total Bultos</TableHead>
                  <TableHead className="text-center">Órdenes de Compra</TableHead>
                  <TableHead className="text-center">Creado Por</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs divide-y divide-slate-100">
                {snapshots.map((s) => (
                  <TableRow
                    key={s.id}
                    className={activeSnapshotId === s.id ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {activeSnapshotId === s.id && (
                          <Badge className="bg-blue-600 text-white text-[9px] px-1.5 py-0">Activo</Badge>
                        )}
                        <span className="font-bold text-slate-900">{s.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 block font-mono">
                        PC: {s.employeesPC} | MA: {s.employeesMA} combos
                      </span>
                    </TableCell>
                    <TableCell className="text-center font-mono text-slate-600">
                      {format(new Date(s.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}
                    </TableCell>
                    <TableCell className="text-center font-mono font-medium">{s.totalEmployees} colaboradores</TableCell>
                    <TableCell className="text-center font-mono font-extrabold text-procarni-primary">
                      {s.result.totalGlobalBultos} bultos
                    </TableCell>
                    <TableCell className="text-center">
                      {s.generatedPurchaseOrders && s.generatedPurchaseOrders.length > 0 ? (
                        <div className="flex flex-col gap-1 items-center">
                          {s.generatedPurchaseOrders.map((po, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => navigate(`/purchase-orders/${po.orderId}`)}
                              className="inline-flex items-center gap-1 text-[11px] text-procarni-blue hover:underline font-mono"
                            >
                              <span>
                                OC {po.sequenceNumber || po.orderId.slice(0, 6)} ({po.companyName.split(' ')[0]})
                              </span>
                              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Ninguna</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center text-slate-600">{s.createdBy}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onLoadSnapshot(s)}
                          title="Cargar snapshot en la calculadora"
                          className="h-8 text-xs text-procarni-blue hover:bg-blue-50 font-semibold"
                        >
                          <RotateCcw className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                          Cargar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => generateDotacionPDF(s.result, s.createdBy)}
                          title="Descargar PDF de este snapshot"
                          aria-label={`Descargar PDF de ${s.name}`}
                          className="h-8 text-xs text-procarni-primary hover:bg-red-50"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDeleteSnapshot(s.id, s.name)}
                          title="Eliminar snapshot"
                          aria-label={`Eliminar snapshot ${s.name}`}
                          className="h-8 text-xs text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </Card>
  );
};
