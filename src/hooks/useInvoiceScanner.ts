import { useState, useMemo, useRef, useEffect } from 'react';
import { createWorker } from 'tesseract.js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAllMaterialsWithoutFilters,
  getAllUnits,
  getAllSuppliers,
  searchMaterialsBySupplier,
} from '@/integrations/supabase/data';
import { BatchItemForm, filterUnitsForCategory } from '@/components/MaterialCatalogBatchModal';
import { showSuccess, showError, showWarning } from '@/utils/toast';
import { Supplier, Material } from '@/integrations/supabase/types';
import {
  extractStructuredInvoiceFromOcrText,
  getGeminiApiKey,
  formatVenRif,
} from '@/services/invoiceExtractionService';
import { ExtractedInvoiceSchema } from '@/types/invoiceExtractor';
import {
  CatalogMaterialOption,
  ExtractedLineItem,
  InvoiceHeaderInfo,
  matchMaterialInCatalog,
  normalizeText,
  parseSeniatTicketText,
} from '@/utils/invoiceOcrParser';

interface UseInvoiceScannerParams {
  isOpen: boolean;
  onClose: () => void;
  supplierId?: string;
  supplierName?: string;
  onInsertItems: (items: BatchItemForm[]) => void;
  onInvoiceHeaderDetected?: (header: InvoiceHeaderInfo) => void;
  onSupplierSelected?: (supplier: { id: string; name: string; rif?: string }) => void;
}

export function useInvoiceScanner({
  isOpen,
  onClose,
  supplierId,
  supplierName,
  onInsertItems,
  onInvoiceHeaderDetected,
  onSupplierSelected,
}: UseInvoiceScannerParams) {
  const queryClient = useQueryClient();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const [extractedRawText, setExtractedRawText] = useState('');
  const [hasScanned, setHasScanned] = useState(false);
  const [showRawText, setShowRawText] = useState(false);
  const [extractionMethod, setExtractionMethod] = useState<'gemini' | 'regex' | null>(null);

  const [activeSupplierId, setActiveSupplierId] = useState<string>(supplierId || '');
  const [activeSupplierName, setActiveSupplierName] = useState<string>(supplierName || '');

  const [isCreateSupplierOpen, setIsCreateSupplierOpen] = useState(false);
  const [isCreateMaterialOpen, setIsCreateMaterialOpen] = useState(false);
  const [targetItemForCreation, setTargetItemForCreation] = useState<ExtractedLineItem | null>(null);
  const [materialInitialName, setMaterialInitialName] = useState('');

  const [headerInfo, setHeaderInfo] = useState<InvoiceHeaderInfo>({});
  const [items, setItems] = useState<ExtractedLineItem[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const { data: allMaterials = [] } = useQuery<CatalogMaterialOption[]>({
    queryKey: ['allMaterialsForScanner'],
    queryFn: getAllMaterialsWithoutFilters,
    enabled: isOpen,
  });

  const { data: units = [] } = useQuery({
    queryKey: ['unitsOfMeasureScanner'],
    queryFn: getAllUnits,
    enabled: isOpen,
  });

  const { data: allSuppliers = [] } = useQuery<Supplier[]>({
    queryKey: ['allSuppliersForScanner'],
    queryFn: getAllSuppliers,
    enabled: isOpen,
  });

  const { data: supplierMaterials = [] } = useQuery<CatalogMaterialOption[]>({
    queryKey: ['supplier_materials_for_scanner', activeSupplierId],
    queryFn: () => (activeSupplierId ? searchMaterialsBySupplier(activeSupplierId, '') : Promise.resolve([])),
    enabled: isOpen && !!activeSupplierId,
  });

  const combinedAvailableMaterials = useMemo(() => {
    const map = new Map<string, CatalogMaterialOption>();

    supplierMaterials.forEach((m) => {
      if (m && m.id) {
        map.set(m.id, { ...m, isSupplierAssociated: true });
      }
    });

    allMaterials.forEach((m) => {
      if (m && m.id && !map.has(m.id)) {
        map.set(m.id, { ...m, isSupplierAssociated: false });
      }
    });

    return Array.from(map.values());
  }, [supplierMaterials, allMaterials]);

  useEffect(() => {
    if (!isOpen) {
      setImageFile(null);
      setImagePreview(null);
      setIsProcessing(false);
      setOcrProgress(0);
      setOcrStatusText('');
      setExtractedRawText('');
      setHasScanned(false);
      setShowRawText(false);
      setExtractionMethod(null);
      setHeaderInfo({});
      setItems([]);
      setActiveSupplierId(supplierId || '');
      setActiveSupplierName(supplierName || '');
    } else {
      setActiveSupplierId(supplierId || '');
      setActiveSupplierName(supplierName || '');
    }
  }, [isOpen, supplierId, supplierName]);

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const parseGeminiExtractedData = async (aiData: ExtractedInvoiceSchema, fullText: string) => {
    const detectedRif = formatVenRif(aiData.emisor?.rif || '');
    const detectedSupplier = aiData.emisor?.razon_social || '';
    const detectedInvNumber = aiData.documento?.numero_factura || '';
    const detectedDate = aiData.documento?.fecha_emision || '';

    let detectedSerial = '';
    const serialMatch = fullText.match(/\b([Zz]\d[A-Za-z0-9]{7,11})\b/);
    if (serialMatch) detectedSerial = serialMatch[1].toUpperCase();

    let matchedSupp: Supplier | null = null;
    let currentSuppMaterials: CatalogMaterialOption[] = [];

    if (allSuppliers.length > 0) {
      const cleanRif = detectedRif.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const normSupp = normalizeText(detectedSupplier);

      matchedSupp =
        allSuppliers.find((s) => {
          const sRif = (s.rif || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
          if (
            cleanRif &&
            sRif &&
            (cleanRif === sRif || cleanRif.startsWith(sRif) || sRif.startsWith(cleanRif))
          ) {
            return true;
          }
          if (
            normSupp &&
            (normalizeText(s.name) === normSupp ||
              normSupp.includes(normalizeText(s.name)) ||
              normalizeText(s.name).includes(normSupp))
          ) {
            return true;
          }
          return false;
        }) || null;

      if (matchedSupp) {
        setActiveSupplierId(matchedSupp.id);
        setActiveSupplierName(matchedSupp.name);
        if (onSupplierSelected) {
          onSupplierSelected({
            id: matchedSupp.id,
            name: matchedSupp.name,
            rif: matchedSupp.rif,
          });
        }
        try {
          currentSuppMaterials = (await searchMaterialsBySupplier(
            matchedSupp.id,
            ''
          )) as CatalogMaterialOption[];
        } catch (err) {
          console.warn('Error fetching supplier materials:', err);
        }
      }
    }

    const catalogMap = new Map<string, CatalogMaterialOption>();
    currentSuppMaterials.forEach((m) => {
      if (m && m.id) catalogMap.set(m.id, { ...m, isSupplierAssociated: true });
    });
    allMaterials.forEach((m) => {
      if (m && m.id && !catalogMap.has(m.id)) {
        catalogMap.set(m.id, { ...m, isSupplierAssociated: false });
      }
    });
    const catalogForMatching = Array.from(catalogMap.values());

    const finalSupplierName =
      (matchedSupp ? matchedSupp.name : detectedSupplier) || activeSupplierName || supplierName || '';
    const finalRif = matchedSupp?.rif || detectedRif;

    const header: InvoiceHeaderInfo = {
      supplierName: finalSupplierName,
      rif: finalRif,
      invoiceNumber: detectedInvNumber,
      issueDate: detectedDate,
      serialMachine: detectedSerial,
    };
    setHeaderInfo(header);
    if (onInvoiceHeaderDetected && (header.rif || header.invoiceNumber)) {
      onInvoiceHeaderDetected(header);
    }

    const parsedLines: ExtractedLineItem[] = (aiData.items || []).map((it, idx) => {
      const matched = matchMaterialInCatalog(it.descripcion, catalogForMatching);
      return {
        id: `gemini-${idx}-${Date.now()}`,
        originalText: `${it.cantidad} ${it.unidad} x ${it.precio_unitario} - ${it.descripcion}`,
        rawMaterialName: it.descripcion,
        quantity: it.cantidad || 1,
        unitName: it.unidad || 'UND',
        unitPrice: it.precio_unitario || 0,
        matchedMaterial: matched.material,
        status: matched.status,
      };
    });

    setItems(parsedLines);
  };

  const parseExtractedText = (text: string) => {
    const {
      detectedRif,
      detectedSupplier,
      detectedInvNumber,
      detectedDate,
      detectedSerial,
      parsedLines,
    } = parseSeniatTicketText(text, allMaterials);

    if (!activeSupplierId && allSuppliers.length > 0) {
      const cleanRif = detectedRif.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const normSupp = normalizeText(detectedSupplier);

      const matchedSupp = allSuppliers.find((s) => {
        const sRif = (s.rif || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        if (cleanRif && sRif && cleanRif === sRif) return true;
        if (normSupp && normalizeText(s.name) === normSupp) return true;
        return false;
      });

      if (matchedSupp) {
        setActiveSupplierId(matchedSupp.id);
        setActiveSupplierName(matchedSupp.name);
        if (onSupplierSelected) {
          onSupplierSelected({
            id: matchedSupp.id,
            name: matchedSupp.name,
            rif: matchedSupp.rif,
          });
        }
      }
    }

    const header: InvoiceHeaderInfo = {
      supplierName: detectedSupplier || activeSupplierName || supplierName || '',
      rif: detectedRif,
      invoiceNumber: detectedInvNumber,
      issueDate: detectedDate,
      serialMachine: detectedSerial,
    };
    setHeaderInfo(header);
    if (onInvoiceHeaderDetected && (header.rif || header.invoiceNumber)) {
      onInvoiceHeaderDetected(header);
    }

    setItems(parsedLines);
  };

  const processImageOCR = async () => {
    if (!imagePreview) return;
    setIsProcessing(true);
    setOcrProgress(5);
    setOcrStatusText('Iniciando motor de OCR local (Tesseract)...');

    try {
      const worker = await createWorker('spa', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            const prog = Math.round((m.progress || 0) * 85);
            setOcrProgress(prog);
            setOcrStatusText(`Reconociendo texto en factura física... ${prog}%`);
          } else if (m.status) {
            setOcrStatusText(`Procesando imagen: ${m.status}...`);
          }
        },
      });

      const ret = await worker.recognize(imagePreview);
      const fullText = ret.data.text;
      setExtractedRawText(fullText);
      await worker.terminate();

      const geminiApiKey = getGeminiApiKey();
      let usedGemini = false;

      if (geminiApiKey) {
        setOcrProgress(90);
        setOcrStatusText('✨ Estructurando datos fiscales e ítems con Gemini 1.5 Flash...');
        try {
          const aiResult = await extractStructuredInvoiceFromOcrText(fullText, geminiApiKey);
          if (aiResult.success && aiResult.data) {
            await parseGeminiExtractedData(aiResult.data, fullText);
            setExtractionMethod('gemini');
            usedGemini = true;
            showSuccess('Factura estructurada exitosamente con IA Gemini.');
          } else {
            console.warn(
              '[InvoiceScannerModal] Gemini AI extraction failed, falling back to regex:',
              aiResult.error
            );
          }
        } catch (geminiErr) {
          console.warn('[InvoiceScannerModal] Gemini error, falling back to regex:', geminiErr);
        }
      }

      if (!usedGemini) {
        setOcrProgress(95);
        setOcrStatusText('Analizando campos fiscales y líneas con expresiones regulares...');
        parseExtractedText(fullText);
        setExtractionMethod('regex');
        if (!geminiApiKey) {
          showWarning(
            'Procesado con OCR regex local. Configura VITE_GOOGLE_AI_API_KEY en .env para extracción con IA.'
          );
        }
      }

      setOcrProgress(100);
      setHasScanned(true);
    } catch (err) {
      console.error('[InvoiceScannerModal] Error processing OCR:', err);
      setOcrStatusText('Error al procesar la imagen. Intenta con una foto más clara.');
      showError('Error al procesar la imagen con OCR.');
    } finally {
      setIsProcessing(false);
    }
  };

  const updateItem = (id: string, updates: Partial<ExtractedLineItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const addManualLine = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        originalText: 'Fila manual',
        rawMaterialName: '',
        quantity: 1,
        unitName: 'UND',
        unitPrice: 0,
        matchedMaterial: null,
        status: 'unmatched',
      },
    ]);
  };

  const openMaterialCreationForItem = (item: ExtractedLineItem) => {
    setTargetItemForCreation(item);
    setMaterialInitialName(item.rawMaterialName || '');
    setIsCreateMaterialOpen(true);
  };

  const handleMaterialCreated = (newMaterial: Material & { specification?: string }) => {
    queryClient.invalidateQueries({ queryKey: ['allMaterialsForScanner'] });
    queryClient.invalidateQueries({ queryKey: ['materials'] });

    if (targetItemForCreation) {
      const selectedUnitName = newMaterial.unit?.toUpperCase() || targetItemForCreation.unitName;
      updateItem(targetItemForCreation.id, {
        matchedMaterial: newMaterial,
        status: 'matched',
        unitName: selectedUnitName,
      });
      showSuccess(`Material "${newMaterial.name}" creado y asignado a la fila.`);
    }

    setIsCreateMaterialOpen(false);
    setTargetItemForCreation(null);
  };

  const handleSupplierCreated = (newSupplier: Supplier) => {
    queryClient.invalidateQueries({ queryKey: ['allSuppliersForScanner'] });
    queryClient.invalidateQueries({ queryKey: ['suppliers'] });

    setActiveSupplierId(newSupplier.id);
    setActiveSupplierName(newSupplier.name);
    setHeaderInfo((prev) => ({
      ...prev,
      supplierName: newSupplier.name,
      rif: newSupplier.rif || prev.rif,
    }));

    if (onSupplierSelected) {
      onSupplierSelected({ id: newSupplier.id, name: newSupplier.name, rif: newSupplier.rif });
    }

    if (onInvoiceHeaderDetected) {
      onInvoiceHeaderDetected({
        supplierName: newSupplier.name,
        rif: newSupplier.rif,
        invoiceNumber: headerInfo.invoiceNumber,
        issueDate: headerInfo.issueDate,
      });
    }

    showSuccess(`Proveedor "${newSupplier.name}" creado y asociado a la orden.`);
    setIsCreateSupplierOpen(false);
  };

  const handleInsert = () => {
    const validItems: BatchItemForm[] = items
      .filter((item) => item.matchedMaterial && item.quantity > 0)
      .map((item) => {
        const mat = item.matchedMaterial!;
        const availableUnits = filterUnitsForCategory(mat.category, units, mat.name);
        let selectedUnit = availableUnits.find(
          (u) => u.name.toUpperCase() === item.unitName.toUpperCase()
        );
        if (!selectedUnit) {
          selectedUnit = availableUnits[0] || {
            id: mat.unit_id || '',
            name: mat.unit || 'Und',
            abbreviation: 'Und',
          };
        }

        return {
          material_id: mat.id,
          material_name: mat.name,
          materialId: mat.id,
          materialName: mat.name,
          supplier_code: '',
          materialCode: '',
          materialCategory: mat.category || '',
          category: mat.category || '',
          quantity: item.quantity,
          unit_id: selectedUnit.id,
          unitId: selectedUnit.id,
          unit: selectedUnit.name,
          unitName: selectedUnit.name,
          unit_price:
            item.unitPrice > 0 ? item.unitPrice : mat.last_price || mat.estimated_price || 0,
          unitPrice:
            item.unitPrice > 0 ? item.unitPrice : mat.last_price || mat.estimated_price || 0,
          is_exempt: mat.is_exempt || false,
          isExempt: mat.is_exempt || false,
        };
      });

    if (validItems.length === 0) {
      showError(
        'Debes seleccionar o confirmar el material en el catálogo para al menos una fila antes de insertar.'
      );
      return;
    }

    if (activeSupplierId && onSupplierSelected) {
      onSupplierSelected({
        id: activeSupplierId,
        name: activeSupplierName,
        rif: headerInfo.rif,
      });
    }

    if (
      onInvoiceHeaderDetected &&
      (activeSupplierName ||
        headerInfo.supplierName ||
        headerInfo.rif ||
        headerInfo.invoiceNumber ||
        headerInfo.issueDate)
    ) {
      onInvoiceHeaderDetected({
        supplierName: activeSupplierName || headerInfo.supplierName,
        rif: headerInfo.rif,
        invoiceNumber: headerInfo.invoiceNumber,
        issueDate: headerInfo.issueDate,
      });
    }

    onInsertItems(validItems);
    onClose();
  };

  const matchedSupplierObject = useMemo(() => {
    if (activeSupplierId) {
      return allSuppliers.find((s) => s.id === activeSupplierId) || null;
    }
    return null;
  }, [allSuppliers, activeSupplierId]);

  const resetImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setItems([]);
    setHasScanned(false);
  };

  return {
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
  };
}
