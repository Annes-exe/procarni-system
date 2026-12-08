import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { showError, showSuccess } from '@/utils/toast';

export interface OrderItem {
  id: string;
  sequence_number: number | null;
  issue_date: string | null;
  credit_days: number | null;
  created_at: string | null;
  status: string;
  payment_terms: string | null;
  currency: 'USD' | 'VES' | 'EUR';
  exchange_rate: number | null;
  paid_amount: number | null;
  observations: string | null;
  suppliers: { name: string } | null;
  type: 'purchase_order' | 'service_order';
  displayId: string;
  totalAmount: number;
  baseImponible: number;
  montoIVA: number;
}

export interface PaymentTransaction {
  id: string;
  order_id: string;
  order_type: 'purchase_order' | 'service_order';
  payment_date: string;
  amount: number;
  currency: 'USD' | 'VES' | 'EUR';
  exchange_rate: number | null;
  converted_amount: number;
  registered_by: string | null;
  previous_paid: number;
  new_paid: number;
  notes: string | null;
  created_at: string;
}

export interface KardexRecord extends PaymentTransaction {
  displayId: string;
  supplierName: string;
  totalAmount: number;
  orderCurrency: 'USD' | 'VES' | 'EUR';
}

export type SortOption = 'urgency' | 'number_asc' | 'number_desc' | 'value_desc' | 'date_desc';

export const formatPaymentCurrency = (amount: number, currency: string) => {
  return new Intl.NumberFormat('es-VE', {
    style: 'currency',
    currency,
  }).format(amount);
};

export const exportKardexXLSX = (filteredKardex: KardexRecord[]) => {
  if (filteredKardex.length === 0) {
    showError('No hay datos para exportar.');
    return;
  }

  const data = filteredKardex.map((tx) => ({
    'Fecha/Hora': new Date(tx.payment_date).toLocaleString('es-VE'),
    'Nro Documento': tx.displayId,
    Proveedor: tx.supplierName,
    'Monto Aportado': tx.amount,
    'Moneda Pago': tx.currency,
    'Tasa de Cambio': tx.exchange_rate || 'N/A',
    'Monto Acreditado': tx.converted_amount,
    'Moneda Documento': tx.orderCurrency,
    Notas: tx.notes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Historial de Pagos');

  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `reporte_cxp_pagos_${dateStr}.xlsx`);
  showSuccess('Reporte de Pagos en Excel (.xlsx) descargado exitosamente.');
};

export const exportKardexPDF = (
  filteredKardex: KardexRecord[],
  filters: {
    startDateFilter: string;
    endDateFilter: string;
    selectedSupplierFilter: string;
    searchTerm: string;
  }
) => {
  if (filteredKardex.length === 0) {
    showError('No hay datos para exportar.');
    return;
  }

  try {
    const doc = new jsPDF({ orientation: 'landscape' });
    const dateStr = new Date().toLocaleDateString('es-VE');

    const rangeStr =
      filters.startDateFilter || filters.endDateFilter
        ? `Período: ${filters.startDateFilter || 'Inicio'} al ${filters.endDateFilter || 'Fin'}`
        : 'Período: Histórico Completo';

    const supplierStr =
      filters.selectedSupplierFilter !== 'all' ? `Proveedor: ${filters.selectedSupplierFilter}` : 'Proveedores: Todos';

    const searchStr = filters.searchTerm.trim() ? `Búsqueda: "${filters.searchTerm}"` : '';

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(27, 41, 74);
    doc.text('PROCARNI', 14, 20);

    doc.setFontSize(8);
    doc.setTextColor(136, 10, 10);
    doc.text('SYSTEM', 14, 24);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text('Historial de Transacciones de Pago', 280, 18, { align: 'right' });

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Fecha Emisión: ${dateStr}`, 280, 23, { align: 'right' });

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${rangeStr}  |  ${supplierStr}${searchStr ? '  |  ' + searchStr : ''}`, 14, 32);

    const tableRows = filteredKardex.map((tx) => [
      new Date(tx.payment_date).toLocaleString('es-VE'),
      tx.displayId,
      tx.supplierName,
      formatPaymentCurrency(tx.amount, tx.currency),
      tx.exchange_rate ? `@ ${tx.exchange_rate.toFixed(4)}` : 'N/A',
      formatPaymentCurrency(tx.converted_amount, tx.orderCurrency),
      tx.notes || '',
    ]);

    const totalVES = filteredKardex.filter((tx) => tx.currency === 'VES').reduce((sum, tx) => sum + tx.amount, 0);
    const totalUSD = filteredKardex.filter((tx) => tx.currency === 'USD').reduce((sum, tx) => sum + tx.amount, 0);
    const totalEUR = filteredKardex.filter((tx) => tx.currency === 'EUR').reduce((sum, tx) => sum + tx.amount, 0);

    const transaccionSummaryArr: string[] = [];
    if (totalVES > 0)
      transaccionSummaryArr.push(`Bs. ${totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    if (totalUSD > 0)
      transaccionSummaryArr.push(`$ ${totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    if (totalEUR > 0)
      transaccionSummaryArr.push(`€ ${totalEUR.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

    const summaryTransaccionText = transaccionSummaryArr.length > 0 ? transaccionSummaryArr.join('\n') : '-';

    const totalAcreditadoVES = filteredKardex
      .filter((tx) => tx.orderCurrency === 'VES')
      .reduce((sum, tx) => sum + tx.converted_amount, 0);
    const totalAcreditadoUSD = filteredKardex
      .filter((tx) => tx.orderCurrency === 'USD')
      .reduce((sum, tx) => sum + tx.converted_amount, 0);
    const totalAcreditadoEUR = filteredKardex
      .filter((tx) => tx.orderCurrency === 'EUR')
      .reduce((sum, tx) => sum + tx.converted_amount, 0);

    const acreditadoSummaryArr: string[] = [];
    if (totalAcreditadoVES > 0)
      acreditadoSummaryArr.push(
        `Bs. ${totalAcreditadoVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      );
    if (totalAcreditadoUSD > 0)
      acreditadoSummaryArr.push(
        `$ ${totalAcreditadoUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      );
    if (totalAcreditadoEUR > 0)
      acreditadoSummaryArr.push(
        `€ ${totalAcreditadoEUR.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      );

    const summaryAcreditadoText = acreditadoSummaryArr.length > 0 ? acreditadoSummaryArr.join('\n') : '-';

    tableRows.push(['TOTALES', '', '', summaryTransaccionText, '', summaryAcreditadoText, '']);

    autoTable(doc, {
      startY: 38,
      head: [
        [
          'Fecha/Hora',
          'Documento',
          'Proveedor',
          'Monto Transacción',
          'Tasa de Cambio',
          'Monto Acreditado',
          'Observaciones / Notas',
        ],
      ],
      body: tableRows,
      theme: 'plain',
      headStyles: {
        fillColor: [248, 250, 252],
        textColor: [71, 85, 105],
        fontStyle: 'bold',
        fontSize: 8.5,
        lineWidth: { bottom: 1.5 },
        lineColor: [203, 213, 225],
      },
      bodyStyles: {
        textColor: [15, 23, 42],
        fontSize: 8,
        lineWidth: { bottom: 0.5 },
        lineColor: [226, 232, 240],
      },
      alternateRowStyles: {
        fillColor: [255, 255, 255],
      },
      styles: {
        cellPadding: 2.5,
      },
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 28, fontStyle: 'bold' },
        2: { cellWidth: 55, fontStyle: 'bold', textColor: [27, 41, 74] },
        3: { cellWidth: 32, halign: 'right', fontStyle: 'bold', textColor: [14, 87, 8] },
        4: { cellWidth: 25, halign: 'right' },
        5: { cellWidth: 35, halign: 'right', fontStyle: 'bold', textColor: [27, 41, 74] },
        6: { cellWidth: 'auto' },
      },
      didParseCell: (data) => {
        if (data.row.index === tableRows.length - 1) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [241, 245, 249];
          if (data.column.index === 3) data.cell.styles.textColor = [14, 87, 8];
          if (data.column.index === 5) data.cell.styles.textColor = [27, 41, 74];
        }
      },
    });

    // @ts-expect-error - lastAutoTable is injected dynamically by jspdf-autotable
    const finalY = doc.lastAutoTable?.finalY || 120;

    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('* Monto Transacción: Muestra el acumulado abonado según la moneda del pago (Bs., $, €).', 14, finalY + 7);
    doc.text(
      '* Monto Acreditado: Muestra el acumulado abonado equivalente según la moneda original del documento (Bs., $, €).',
      14,
      finalY + 12
    );

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Reporte generado automáticamente desde el panel de control de CXP.', 148, finalY + 22, { align: 'center' });

    const fileDate = new Date().toISOString().split('T')[0];
    doc.save(`Reporte_Historial_Pagos_CXP_${fileDate}.pdf`);
    showSuccess('Reporte PDF del Historial de Pagos descargado exitosamente.');
  } catch (error) {
    console.error('Kardex PDF Export Error:', error);
    showError('Ocurrió un error al generar el PDF del historial de pagos.');
  }
};

export const exportPrepagoXLSX = (processedPrepagoOrders: OrderItem[]) => {
  if (processedPrepagoOrders.length === 0) {
    showError('No hay datos para exportar.');
    return;
  }

  const data = processedPrepagoOrders.map((order) => {
    const issueDateObj = new Date(order.issue_date || order.created_at || '');
    const creditDaysVal = order.credit_days || 0;
    const dueDateVal = new Date(issueDateObj.getTime() + creditDaysVal * 24 * 60 * 60 * 1000);

    const rate = order.currency === 'VES' && order.exchange_rate ? order.exchange_rate : 1;
    const baseUSD = order.baseImponible / rate;
    const ivaUSD = order.montoIVA / rate;
    const totalUSD = order.totalAmount / rate;

    return {
      FECHA: issueDateObj.toLocaleDateString('es-VE'),
      'FACT Nº': '-',
      DESCRIPCION: order.observations || order.displayId,
      'BASE ($)': Number(baseUSD.toFixed(2)),
      '75% IVA ($)': Number((ivaUSD * 0.75).toFixed(2)),
      '25% IVA ($)': Number((ivaUSD * 0.25).toFixed(2)),
      'TOTAL $': Number(totalUSD.toFixed(2)),
      'FECHA TOPE': dueDateVal.toLocaleDateString('es-VE'),
      PROVEEDOR: order.suppliers?.name || 'Desconocido',
      'MONEDA ORIGEN': order.currency,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Reporte Prepago');

  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `reporte_prepago_cxp_${dateStr}.xlsx`);
  showSuccess('Reporte Prepago en Excel (.xlsx) descargado exitosamente.');
};

export const exportPrepagoPDF = (
  processedPrepagoOrders: OrderItem[],
  filters: {
    prepagoStartDate: string;
    prepagoEndDate: string;
    prepagoSupplier: string;
    prepagoSort: string;
  }
) => {
  if (processedPrepagoOrders.length === 0) {
    showError('No hay datos para exportar.');
    return;
  }

  try {
    const doc = new jsPDF({ orientation: 'landscape' });
    const dateStr = new Date().toLocaleDateString('es-VE');

    const rangeStr =
      filters.prepagoStartDate || filters.prepagoEndDate
        ? `Período: ${filters.prepagoStartDate || 'Inicio'} al ${filters.prepagoEndDate || 'Fin'}`
        : 'Período: Completo';

    const supplierStr = filters.prepagoSupplier !== 'all' ? `Proveedor: ${filters.prepagoSupplier}` : 'Proveedores: Todos';

    const filterSortStr =
      filters.prepagoSort === 'urgency'
        ? 'Criterio: Más urgentes primero'
        : filters.prepagoSort === 'amount_desc'
          ? 'Criterio: Montos más altos'
          : filters.prepagoSort === 'number_asc'
            ? 'Criterio: Nro de Orden (Asc)'
            : filters.prepagoSort === 'number_desc'
              ? 'Criterio: Nro de Orden (Desc)'
              : 'Criterio: Todas';

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(27, 41, 74);
    doc.text('PROCARNI', 14, 20);

    doc.setFontSize(8);
    doc.setTextColor(136, 10, 10);
    doc.text('SYSTEM', 14, 24);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text('Reporte de Cuentas por Pagar', 280, 18, { align: 'right' });

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Fecha Emisión: ${dateStr}`, 280, 23, { align: 'right' });

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${rangeStr}  |  ${supplierStr}  |  ${filterSortStr}`, 14, 32);

    let sumBaseUSD = 0;
    let sumIva75USD = 0;
    let sumIva25USD = 0;
    let sumTotalUSD = 0;

    const tableRows = processedPrepagoOrders.map((order) => {
      const issueDateObj = new Date(order.issue_date || order.created_at || '');
      const creditDaysVal = order.credit_days || 0;
      const dueDateVal = new Date(issueDateObj.getTime() + creditDaysVal * 24 * 60 * 60 * 1000);

      const rate = order.currency === 'VES' && order.exchange_rate ? order.exchange_rate : 1;
      const baseUSD = order.baseImponible / rate;
      const ivaUSD = order.montoIVA / rate;
      const totalUSD = order.totalAmount / rate;

      sumBaseUSD += baseUSD;
      sumIva75USD += ivaUSD * 0.75;
      sumIva25USD += ivaUSD * 0.25;
      sumTotalUSD += totalUSD;

      const descriptionStr = `${order.suppliers?.name || 'Desconocido'} (${order.displayId}${
        order.observations ? ' - ' + order.observations : ''
      })`;

      return [
        issueDateObj.toLocaleDateString('es-VE'),
        '-',
        descriptionStr,
        `$${baseUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        `$${(ivaUSD * 0.75).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        `$${(ivaUSD * 0.25).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        `$${totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        dueDateVal.toLocaleDateString('es-VE'),
      ];
    });

    tableRows.push([
      'TOTAL',
      '',
      'TOTAL DE CADA COLUMNA',
      `$${sumBaseUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `$${sumIva75USD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `$${sumIva25USD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `$${sumTotalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      '',
    ]);

    autoTable(doc, {
      startY: 38,
      head: [['Fecha', 'Fact Nº', 'Descripción / Orden / Proveedor', 'Base ($)', '75% IVA ($)', '25% IVA ($)', 'Total $', 'Fecha Tope']],
      body: tableRows,
      theme: 'plain',
      headStyles: {
        fillColor: [248, 250, 252],
        textColor: [71, 85, 105],
        fontStyle: 'bold',
        fontSize: 8.5,
        lineWidth: { bottom: 1.5 },
        lineColor: [203, 213, 225],
      },
      bodyStyles: {
        textColor: [15, 23, 42],
        fontSize: 8,
        lineWidth: { bottom: 0.5 },
        lineColor: [226, 232, 240],
      },
      alternateRowStyles: {
        fillColor: [255, 255, 255],
      },
      styles: {
        cellPadding: 2.5,
      },
      columnStyles: {
        0: { cellWidth: 22 },
        1: { cellWidth: 18 },
        2: { cellWidth: 100 },
        3: { cellWidth: 28, halign: 'right' },
        4: { cellWidth: 28, halign: 'right' },
        5: { cellWidth: 28, halign: 'right' },
        6: { cellWidth: 28, halign: 'right', fontStyle: 'bold', textColor: [27, 41, 74] },
        7: { cellWidth: 22 },
      },
      didParseCell: (data) => {
        if (data.row.index === tableRows.length - 1) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [241, 245, 249];
          if (data.column.index === 6) data.cell.styles.textColor = [14, 87, 8];
        }
      },
    });

    // @ts-expect-error - lastAutoTable is injected dynamically by jspdf-autotable
    const finalY = doc.lastAutoTable?.finalY || 120;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Reporte generado automáticamente desde el panel de control de CXP.', 148, finalY + 15, { align: 'center' });

    doc.save(`Reporte_Prepago_CXP_${new Date().toISOString().split('T')[0]}.pdf`);
    showSuccess('Reporte PDF descargado exitosamente.');
  } catch (error) {
    console.error('PDF Error:', error);
    showError('Ocurrió un error al generar el PDF.');
  }
};
