import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Camera,
  UploadCloud,
  Sparkles,
  Loader2,
  Building2,
  RefreshCw,
  Zap,
  ArrowRight,
  Copy,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { BatchItemForm } from './MaterialCatalogBatchModal';
import MaterialCreationDialog from '@/components/MaterialCreationDialog';
import SupplierCreationDialog from '@/components/SupplierCreationDialog';
import { showSuccess } from '@/utils/toast';
import { useInvoiceScanner } from '@/hooks/useInvoiceScanner';
import { ScannerHeaderSection } from '@/components/invoice-scanner/ScannerHeaderSection';
import { ScannerItemsSection } from '@/components/invoice-scanner/ScannerItemsSection';

export type { ExtractedLineItem } from '@/utils/invoiceOcrParser';

interface InvoiceScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplierId?: string;
  supplierName?: string;
  currency: 'USD' | 'VES' | 'EUR';
  exchangeRate?: number | null;
  onInsertItems: (items: BatchItemForm[]) => void;
  onInvoiceHeaderDetected?: (header: {
    supplierName?: string;
    rif?: string;
    invoiceNumber?: string;
    issueDate?: string;
  }) => void;
  onSupplierSelected?: (supplier: { id: string; name: string; rif?: string }) => void;
}

export const InvoiceScannerModal: React.FC<InvoiceScannerModalProps> = ({
  isOpen,
  onClose,
  supplierId,
  supplierName,
  currency,
  onInsertItems,
  onInvoiceHeaderDetected,
  onSupplierSelected,
}) => {
  const {
    imageFile,
    imagePreview,
    isProcessing,
    ocrProgress,
    ocrStatusText,
    extractedRawText,
    hasScanned,
    showRawText,
    setShowRawText,
    extractionMethod,
    activeSupplierId,
    setActiveSupplierId,
    activeSupplierName,
    setActiveSupplierName,
    isCreateSupplierOpen,
    setIsCreateSupplierOpen,
    isCreateMaterialOpen,
    setIsCreateMaterialOpen,
    setTargetItemForCreation,
    materialInitialName,
    headerInfo,
    setHeaderInfo,
    items,
    fileInputRef,
    cameraInputRef,
    allSuppliers,
    combinedAvailableMaterials,
    matchedSupplierObject,
    handleFileSelect,
    processImageOCR,
    updateItem,
    removeItem,
    addManualLine,
    openMaterialCreationForItem,
    handleMaterialCreated,
    handleSupplierCreated,
    handleInsert,
    resetImage,
  } = useInvoiceScanner({
    isOpen,
    onClose,
    supplierId,
    supplierName,
    onInsertItems,
    onInvoiceHeaderDetected,
    onSupplierSelected,
  });

  const matchedCount = items.filter((i) => i.matchedMaterial).length;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-6xl w-[96vw] max-h-[92vh] flex flex-col p-0 overflow-hidden bg-white/95 backdrop-blur-xl border border-slate-100 shadow-2xl rounded-3xl">
          <DialogHeader className="p-6 pb-4 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-procarni-primary/10 text-procarni-primary">
                  <Camera className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-extrabold text-procarni-dark text-balance">
                    Escáner de Factura / Recibo (OCR)
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 font-medium text-pretty">
                    Escanea o sube la foto de una factura física para extraer automáticamente ítems,
                    precios y cantidades.
                  </DialogDescription>
                </div>
              </div>
              {activeSupplierName && (
                <Badge
                  variant="outline"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-white border-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  <Building2 className="h-3.5 w-3.5 text-procarni-primary" aria-hidden="true" />
                  {activeSupplierName}
                </Badge>
              )}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
            {!imagePreview ? (
              <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-slate-200 hover:border-procarni-primary/50 bg-slate-50/50 hover:bg-procarni-primary/5 rounded-3xl transition-all duration-300 text-center space-y-4">
                <div className="p-4 rounded-full bg-white shadow-md text-procarni-primary">
                  <UploadCloud className="h-10 w-10 animate-pulse" aria-hidden="true" />
                </div>
                <div className="space-y-1 max-w-md">
                  <h3 className="font-bold text-base text-procarni-dark">
                    Carga o toma una foto del recibo
                  </h3>
                  <p className="text-xs text-slate-500 text-pretty">
                    Admite imágenes JPG, PNG o capturas directas desde la cámara del celular.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 justify-center pt-2">
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={cameraInputRef}
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  />
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => cameraInputRef.current?.click()}
                    className="bg-procarni-primary hover:bg-procarni-primary/90 text-white rounded-2xl shadow-lg shadow-procarni-primary/20 flex items-center gap-2 h-11 px-5"
                  >
                    <Camera className="h-5 w-5" aria-hidden="true" />
                    Tomar Foto con Cámara
                  </Button>

                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="border-slate-200 hover:bg-white text-slate-700 rounded-2xl flex items-center gap-2 h-11 px-5"
                  >
                    <UploadCloud className="h-5 w-5 text-slate-500" aria-hidden="true" />
                    Seleccionar Archivo
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-4">
                    <img
                      src={imagePreview}
                      alt="Previsualización de Factura"
                      className="h-16 w-16 object-cover rounded-xl border border-slate-200 shadow-sm"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-procarni-dark truncate max-w-[250px]">
                        {imageFile?.name || 'Fotografía de Factura'}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-mono">
                        {imageFile ? `${(imageFile.size / 1024).toFixed(1)} KB` : 'Imagen lista'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={resetImage}
                      className="h-9 text-xs rounded-xl border-slate-200 text-slate-600 hover:text-red-600"
                      disabled={isProcessing}
                    >
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      Cambiar Foto
                    </Button>

                    {!items.length && !isProcessing && (
                      <Button
                        type="button"
                        onClick={processImageOCR}
                        className="h-9 text-xs rounded-xl bg-procarni-primary hover:bg-procarni-primary/90 text-white shadow-md flex items-center gap-1.5"
                      >
                        <Zap className="h-4 w-4" aria-hidden="true" />
                        Procesar OCR
                      </Button>
                    )}
                  </div>
                </div>

                {isProcessing && (
                  <div className="p-6 bg-procarni-primary/5 rounded-2xl border border-procarni-primary/20 space-y-3 animate-in fade-in-50">
                    <div className="flex justify-between items-center text-xs font-semibold text-procarni-primary">
                      <span className="flex items-center gap-2">
                        <Loader2
                          className="h-4 w-4 animate-spin text-procarni-primary"
                          aria-hidden="true"
                        />
                        {ocrStatusText}
                      </span>
                      <span className="font-mono tabular-nums">{ocrProgress}%</span>
                    </div>
                    <Progress value={ocrProgress} className="h-2 bg-procarni-primary/20" />
                  </div>
                )}

                {(hasScanned || Object.keys(headerInfo).length > 0) && (
                  <ScannerHeaderSection
                    headerInfo={headerInfo}
                    setHeaderInfo={setHeaderInfo}
                    matchedSupplierObject={matchedSupplierObject}
                    activeSupplierId={activeSupplierId}
                    setActiveSupplierId={setActiveSupplierId}
                    setActiveSupplierName={setActiveSupplierName}
                    allSuppliers={allSuppliers}
                    onSupplierSelected={onSupplierSelected}
                    onInvoiceHeaderDetected={onInvoiceHeaderDetected}
                    onOpenCreateSupplier={() => setIsCreateSupplierOpen(true)}
                  />
                )}

                {(hasScanned || items.length > 0) && (
                  <ScannerItemsSection
                    items={items}
                    currency={currency}
                    extractionMethod={extractionMethod}
                    combinedAvailableMaterials={combinedAvailableMaterials}
                    onAddManualLine={addManualLine}
                    onUpdateItem={updateItem}
                    onRemoveItem={removeItem}
                    onOpenMaterialCreation={openMaterialCreationForItem}
                  />
                )}

                {extractedRawText && (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setShowRawText(!showRawText)}
                      className="w-full flex items-center justify-between p-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors min-h-[44px]"
                    >
                      <span className="flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        Texto Reconocido por OCR (Ver / Depurar)
                      </span>
                      {showRawText ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    {showRawText && (
                      <div className="p-4 pt-0 space-y-2 border-t border-slate-200 bg-white">
                        <div className="flex justify-end pt-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard.writeText(extractedRawText);
                              showSuccess('Texto OCR copiado al portapapeles');
                            }}
                            className="h-8 text-[11px] rounded-lg gap-1"
                          >
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            Copiar Texto Completo
                          </Button>
                        </div>
                        <pre className="p-3 bg-slate-50 text-[11px] font-mono text-slate-700 rounded-xl overflow-x-auto max-h-[160px] whitespace-pre-wrap border border-slate-100">
                          {extractedRawText}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="p-4 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 font-medium flex flex-col gap-0.5">
              {items.length > 0 && (
                <span>
                  <strong className="text-procarni-dark tabular-nums">{matchedCount}</strong> de{' '}
                  <span className="tabular-nums">{items.length}</span> ítems listos para insertar.
                </span>
              )}
              {extractionMethod === 'gemini' && (
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-purple-500 shrink-0" aria-hidden="true" />
                  Gemini es una IA y puede cometer errores. Verifica siempre los datos antes de
                  importar.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="rounded-2xl border-slate-200 text-slate-600 text-xs h-10 px-4 w-full sm:w-auto"
              >
                Cancelar
              </Button>

              {items.length > 0 && (
                <Button
                  type="button"
                  onClick={handleInsert}
                  disabled={matchedCount === 0}
                  className="bg-procarni-primary hover:bg-procarni-primary/90 text-white rounded-2xl shadow-lg shadow-procarni-primary/20 text-xs font-bold h-10 px-5 w-full sm:w-auto flex items-center gap-1.5"
                >
                  Insertar {matchedCount} Ítems en la Orden
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MaterialCreationDialog
        isOpen={isCreateMaterialOpen}
        onClose={() => {
          setIsCreateMaterialOpen(false);
          setTargetItemForCreation(null);
        }}
        onMaterialCreated={handleMaterialCreated}
        supplierId={activeSupplierId}
        supplierName={activeSupplierName}
        initialName={materialInitialName}
      />

      <SupplierCreationDialog
        isOpen={isCreateSupplierOpen}
        onClose={() => setIsCreateSupplierOpen(false)}
        onSupplierCreated={handleSupplierCreated}
        initialData={{
          name: headerInfo.supplierName || '',
          rif: headerInfo.rif || '',
          payment_terms: 'Contado',
          status: 'Activo',
        }}
      />
    </>
  );
};
