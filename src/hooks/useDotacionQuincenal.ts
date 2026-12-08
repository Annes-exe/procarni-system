import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSession } from '@/components/SessionContextProvider';
import { showSuccess, showError } from '@/utils/toast';
import {
  QuincenaTipo,
  ConsolidatedWarehouseStock,
  ComedorConfig,
  FincaConfig,
  ProductPresentationConfig,
  DotacionSnapshot,
  DotacionAdjustments,
  PurchaseMode,
  ProductPurchaseModes,
} from '@/types/dotacion';
import {
  calculateDotacion,
  computeDaysUntilQuincena,
  EXAMPLE_CONSOLIDATED_STOCK,
  EXAMPLE_EMPLOYEES,
  EXAMPLE_ADJUSTMENTS,
  DEFAULT_PAPEL_USO_DIARIO_BULTOS,
  DEFAULT_AZUCAR_USO_MES_BULTOS,
  DEFAULT_GLOBAL_PURCHASE_MODE,
  MONTH_NAMES,
} from '@/utils/dotacionCalculator';
import { generateDotacionPDF } from '@/utils/dotacionPdfGenerator';
import { dotacionSnapshotService } from '@/services/dotacionSnapshotService';
import { dotacionConfigService } from '@/services/dotacionConfigService';

export type ConfigActiveSection = 'todas' | 'finca' | 'planta' | 'normas' | 'contingencia';

export function useDotacionQuincenal() {
  const { userName, session } = useSession();

  // --- PERIOD STATE ---
  const today = useMemo(() => new Date(), []);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [quincena, setQuincena] = useState<QuincenaTipo>('primera');

  // --- EMPLOYEES PER PERIOD (VARIABLE, STARTS CLEAN IN 0 WAITING FOR USER INPUT) ---
  const [employeesPCMap, setEmployeesPCMap] = useState<Record<string, number>>({
    primera: 0,
    segunda: 0,
  });
  const [employeesMAMap, setEmployeesMAMap] = useState<Record<string, number>>({
    primera: 0,
    segunda: 0,
  });

  const employeesPC = employeesPCMap[quincena] ?? 0;
  const employeesMA = employeesMAMap[quincena] ?? 0;

  const setEmployeesPC = useCallback(
    (val: number) => {
      setEmployeesPCMap((prev) => ({ ...prev, [quincena]: val }));
    },
    [quincena]
  );

  const setEmployeesMA = useCallback(
    (val: number) => {
      setEmployeesMAMap((prev) => ({ ...prev, [quincena]: val }));
    },
    [quincena]
  );

  // --- CONSOLIDATED WAREHOUSE STOCK (VARIABLE, STARTS CLEAN IN 0 WAITING FOR USER INPUT) ---
  const [stock, setStock] = useState<ConsolidatedWarehouseStock>({
    arroz: { bultos: 0, looseUnits: 0 },
    harina: { bultos: 0, looseUnits: 0 },
    azucar: { bultos: 0, looseUnits: 0 },
    papel: { bultos: 0, looseUnits: 0 },
    jabon: { bultos: 0, looseUnits: 0 },
  });

  // --- TRANSICIÓN Y DÍAS PREVIOS AL INICIO DE LA QUINCENA ---
  const initialTodayStr = useMemo(() => {
    const d = new Date();
    const pad = (n: number) => (n < 10 ? '0' + n : n.toString());
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, []);
  const [calculationDate, setCalculationDate] = useState<string>(initialTodayStr);
  const [targetQuincenaDateOverride, setTargetQuincenaDateOverride] = useState<string | null>(null);
  const [manualDaysOverride, setManualDaysOverride] = useState<number | null>(null);

  const defaultTargetDateStr = useMemo(() => {
    return computeDaysUntilQuincena(calculationDate, selectedYear, selectedMonth, quincena).targetStartDate;
  }, [calculationDate, selectedYear, selectedMonth, quincena]);
  const targetQuincenaDate = targetQuincenaDateOverride || defaultTargetDateStr;

  const autoCalculatedDays = useMemo(() => {
    return computeDaysUntilQuincena(calculationDate, selectedYear, selectedMonth, quincena, targetQuincenaDate).autoDays;
  }, [calculationDate, selectedYear, selectedMonth, quincena, targetQuincenaDate]);

  const daysUntilQuincena = manualDaysOverride !== null ? manualDaysOverride : autoCalculatedDays;

  // --- DYNAMIC USER ADJUSTMENTS (+/- BULTOS PER ITEM FOR PC & MA) ---
  const [adjustments, setAdjustments] = useState<DotacionAdjustments>({});

  // --- COMEDOR, FINCA, USO DIARIO, USO MES & PRESENTATIONS (PERSISTENT DEFAULTS) ---
  const initialSavedParams = useMemo(() => dotacionConfigService.getOperationalParameters(), []);
  const [comedor, setComedor] = useState<ComedorConfig>({ ...initialSavedParams.comedor });
  const [finca, setFinca] = useState<FincaConfig>({ ...initialSavedParams.finca });
  const [papelUsoDiarioBultos, setPapelUsoDiarioBultos] = useState<number>(initialSavedParams.papelUsoDiarioBultos);
  const [azucarUsoBultosMap, setAzucarUsoBultosMap] = useState<Record<string, number>>({
    ...initialSavedParams.azucarUsoBultosMap,
  });
  const azucarUsoMesBultos = azucarUsoBultosMap[quincena] ?? 1.5;
  const setAzucarUsoMesBultos = useCallback(
    (val: number) => {
      setAzucarUsoBultosMap((prev) => ({ ...prev, [quincena]: val }));
    },
    [quincena]
  );

  const [presentations, setPresentations] = useState<ProductPresentationConfig>({ ...initialSavedParams.presentations });
  const [globalPurchaseMode, setGlobalPurchaseMode] = useState<PurchaseMode>(
    initialSavedParams.globalPurchaseMode || DEFAULT_GLOBAL_PURCHASE_MODE
  );
  const [purchaseModes, setPurchaseModes] = useState<Partial<ProductPurchaseModes>>({});
  const [surplusTolerancePercent, setSurplusTolerancePercent] = useState<number>(initialSavedParams.surplusTolerancePercent);
  const [arrozMaxSurplusKg, setArrozMaxSurplusKg] = useState<number>(initialSavedParams.arrozMaxSurplusKg);
  const [hasParamsChanges, setHasParamsChanges] = useState<boolean>(false);
  const [contingencyCombosPC, setContingencyCombosPC] = useState<number>(initialSavedParams.contingencyCombosPC ?? 0);
  const [contingencyCombosMA, setContingencyCombosMA] = useState<number>(initialSavedParams.contingencyCombosMA ?? 0);
  const [showAdvancedParams, setShowAdvancedParams] = useState<boolean>(false);
  const [configActiveSection, setConfigActiveSection] = useState<ConfigActiveSection>('todas');

  // --- UI DIALOGS & SNAPSHOTS ---
  const [isPODialogOpen, setIsPODialogOpen] = useState<boolean>(false);
  const [snapshots, setSnapshots] = useState<DotacionSnapshot[]>([]);
  const [isLoadingSnapshots, setIsLoadingSnapshots] = useState<boolean>(false);
  const [activeSnapshotId, setActiveSnapshotId] = useState<string | undefined>(undefined);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // --- LOAD SNAPSHOTS ---
  const loadSnapshots = useCallback(async () => {
    setIsLoadingSnapshots(true);
    try {
      const data = await dotacionSnapshotService.getAll();
      setSnapshots(data);
    } catch (e) {
      console.error('Error loading snapshots:', e);
    } finally {
      setIsLoadingSnapshots(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshots();

    dotacionConfigService.fetchRemoteOperationalParameters().then((remote) => {
      if (remote) {
        setComedor({ ...remote.comedor });
        setFinca({ ...remote.finca });
        setPapelUsoDiarioBultos(remote.papelUsoDiarioBultos);
        setAzucarUsoBultosMap({ ...remote.azucarUsoBultosMap });
        setPresentations({ ...remote.presentations });
        setSurplusTolerancePercent(remote.surplusTolerancePercent);
        setArrozMaxSurplusKg(remote.arrozMaxSurplusKg);
        if (remote.globalPurchaseMode) {
          setGlobalPurchaseMode(remote.globalPurchaseMode);
        }
        if (typeof remote.contingencyCombosPC === 'number') {
          setContingencyCombosPC(remote.contingencyCombosPC);
        }
        if (typeof remote.contingencyCombosMA === 'number') {
          setContingencyCombosMA(remote.contingencyCombosMA);
        }
      }
    });
  }, [loadSnapshots]);

  // --- CALCULATION RESULT (RECOMPUTES IN REAL TIME) ---
  const result = useMemo(() => {
    return calculateDotacion({
      employeesPC,
      employeesMA,
      contingencyCombosPC,
      contingencyCombosMA,
      quincena,
      month: selectedMonth,
      year: selectedYear,
      calculationDate,
      targetQuincenaDate,
      daysUntilQuincena,
      stock,
      comedor,
      finca,
      papelUsoDiarioBultos,
      azucarUsoMesBultos,
      globalPurchaseMode,
      purchaseModes,
      surplusTolerancePercent,
      arrozMaxSurplusKg,
      presentations,
      adjustments,
    });
  }, [
    employeesPC,
    employeesMA,
    contingencyCombosPC,
    contingencyCombosMA,
    quincena,
    selectedMonth,
    selectedYear,
    calculationDate,
    targetQuincenaDate,
    daysUntilQuincena,
    stock,
    comedor,
    finca,
    papelUsoDiarioBultos,
    azucarUsoMesBultos,
    globalPurchaseMode,
    purchaseModes,
    surplusTolerancePercent,
    arrozMaxSurplusKg,
    presentations,
    adjustments,
  ]);

  // --- ADJUSTMENT HANDLERS ---
  const handleModifyAdjustment = useCallback(
    (productId: string, company: 'pc' | 'ma', delta: number) => {
      const companyItems = company === 'pc' ? result.pc.items : result.ma.items;
      const currentItem = companyItems.find((x) => x.productId === productId);
      if (delta < 0 && currentItem && currentItem.bultosToBuy <= 0) {
        return;
      }

      setAdjustments((prev) => {
        const current = prev[productId] || { pc: 0, ma: 0 };
        const currentVal = current[company] || 0;
        const newVal = currentVal + delta;
        return {
          ...prev,
          [productId]: {
            ...current,
            [company]: newVal,
            reason:
              newVal < 0
                ? 'Optimización de sobrante global'
                : newVal > 0
                  ? 'Reserva adicional manual'
                  : undefined,
          },
        };
      });
    },
    [result.pc.items, result.ma.items]
  );

  const handleResetAdjustments = useCallback(() => {
    setAdjustments({});
    showSuccess('Ajustes manuales restablecidos a los valores calculados.');
  }, []);

  // --- GUARDAR PARÁMETROS OPERATIVOS BASE (LOCAL + SUPABASE) ---
  const handleSaveOperationalParameters = useCallback(async () => {
    const paramsToSave = {
      comedor,
      finca,
      papelUsoDiarioBultos,
      azucarUsoBultosMap,
      presentations,
      surplusTolerancePercent,
      arrozMaxSurplusKg,
      globalPurchaseMode,
      contingencyCombosPC,
      contingencyCombosMA,
    };

    const synced = await dotacionConfigService.saveRemoteOperationalParameters(
      paramsToSave,
      session?.user?.email || userName || 'Usuario Almacén'
    );
    setHasParamsChanges(false);
    if (synced) {
      showSuccess('Parámetros guardados y sincronizados con la nube.');
    } else {
      showSuccess('Parámetros guardados localmente. Se mantendrán vigentes para futuros cálculos.');
    }
  }, [
    comedor,
    finca,
    papelUsoDiarioBultos,
    azucarUsoBultosMap,
    presentations,
    surplusTolerancePercent,
    arrozMaxSurplusKg,
    globalPurchaseMode,
    contingencyCombosPC,
    contingencyCombosMA,
    session?.user?.email,
    userName,
  ]);

  const handleResetToSavedParameters = useCallback(() => {
    const saved = dotacionConfigService.getOperationalParameters();
    setComedor({ ...saved.comedor });
    setFinca({ ...saved.finca });
    setPapelUsoDiarioBultos(saved.papelUsoDiarioBultos);
    setAzucarUsoBultosMap({ ...saved.azucarUsoBultosMap });
    setPresentations({ ...saved.presentations });
    setSurplusTolerancePercent(saved.surplusTolerancePercent);
    setArrozMaxSurplusKg(saved.arrozMaxSurplusKg);
    setGlobalPurchaseMode(saved.globalPurchaseMode || DEFAULT_GLOBAL_PURCHASE_MODE);
    setContingencyCombosPC(saved.contingencyCombosPC ?? 0);
    setContingencyCombosMA(saved.contingencyCombosMA ?? 0);
    setHasParamsChanges(false);
    showSuccess('Parámetros restablecidos a la configuración guardada.');
  }, []);

  const handleResetToZero = useCallback(() => {
    setEmployeesPCMap({ primera: 0, segunda: 0 });
    setEmployeesMAMap({ primera: 0, segunda: 0 });
    setStock({
      arroz: { bultos: 0, looseUnits: 0 },
      harina: { bultos: 0, looseUnits: 0 },
      azucar: { bultos: 0, looseUnits: 0 },
      papel: { bultos: 0, looseUnits: 0 },
      jabon: { bultos: 0, looseUnits: 0 },
    });
    setAdjustments({});
    setActiveSnapshotId(undefined);

    const currentConfig = dotacionConfigService.getOperationalParameters();
    setComedor({ ...currentConfig.comedor });
    setFinca({ ...currentConfig.finca });
    setPapelUsoDiarioBultos(currentConfig.papelUsoDiarioBultos);
    setAzucarUsoBultosMap({ ...currentConfig.azucarUsoBultosMap });
    setSurplusTolerancePercent(currentConfig.surplusTolerancePercent);
    setArrozMaxSurplusKg(currentConfig.arrozMaxSurplusKg);
    setContingencyCombosPC(currentConfig.contingencyCombosPC ?? 0);
    setContingencyCombosMA(currentConfig.contingencyCombosMA ?? 0);
    setHasParamsChanges(false);
    showSuccess('Nómina y almacén limpiados en 0. Parámetros operativos conservados.');
  }, []);

  const handleLoadExample = useCallback(() => {
    setEmployeesPCMap({ primera: EXAMPLE_EMPLOYEES.pc, segunda: EXAMPLE_EMPLOYEES.pc });
    setEmployeesMAMap({ primera: EXAMPLE_EMPLOYEES.ma, segunda: EXAMPLE_EMPLOYEES.ma });
    setStock({
      arroz: { ...EXAMPLE_CONSOLIDATED_STOCK.arroz },
      harina: { ...EXAMPLE_CONSOLIDATED_STOCK.harina },
      azucar: { ...EXAMPLE_CONSOLIDATED_STOCK.azucar },
      papel: { ...EXAMPLE_CONSOLIDATED_STOCK.papel },
      jabon: { ...EXAMPLE_CONSOLIDATED_STOCK.jabon },
    });
    setAdjustments({ ...EXAMPLE_ADJUSTMENTS });
    setPapelUsoDiarioBultos(DEFAULT_PAPEL_USO_DIARIO_BULTOS);
    setAzucarUsoMesBultos(DEFAULT_AZUCAR_USO_MES_BULTOS);
    showSuccess('Datos de ejemplo cargados (157 PC / 83 MA, Finca, Comedor, Uso Diario y Uso Mes).');
  }, [setAzucarUsoMesBultos]);

  const handleSaveSnapshot = useCallback(async () => {
    try {
      const snapshotName = `Dotación ${MONTH_NAMES[selectedMonth - 1]} ${selectedYear} - ${
        quincena === 'primera' ? '1.ª Quincena' : '2.ª Quincena'
      }`;

      const saved = await dotacionSnapshotService.save({
        name: snapshotName,
        month: selectedMonth,
        year: selectedYear,
        quincena,
        employeesPC,
        employeesMA,
        totalEmployees: employeesPC + employeesMA,
        stock,
        comedor,
        finca,
        papelUsoDiarioBultos,
        azucarUsoMesBultos,
        presentations,
        adjustments,
        calculationDate,
        targetQuincenaDate,
        daysUntilQuincena,
        result,
        createdBy: userName || 'Usuario Almacén',
      });

      setActiveSnapshotId(saved.id);
      showSuccess(`Snapshot "${saved.name}" guardado en el historial.`);
      await loadSnapshots();
    } catch {
      showError('Error al guardar el snapshot.');
    }
  }, [
    selectedMonth,
    selectedYear,
    quincena,
    employeesPC,
    employeesMA,
    stock,
    comedor,
    finca,
    papelUsoDiarioBultos,
    azucarUsoMesBultos,
    presentations,
    adjustments,
    calculationDate,
    targetQuincenaDate,
    daysUntilQuincena,
    result,
    userName,
    loadSnapshots,
  ]);

  const handleLoadSnapshot = useCallback(
    (s: DotacionSnapshot) => {
      setSelectedMonth(s.month);
      setSelectedYear(s.year);
      setQuincena(s.quincena);
      setEmployeesPCMap((prev) => ({ ...prev, [s.quincena]: s.employeesPC }));
      setEmployeesMAMap((prev) => ({ ...prev, [s.quincena]: s.employeesMA }));
      setStock({ ...s.stock });
      setComedor({ ...s.comedor });
      setFinca({ ...s.finca });
      setPapelUsoDiarioBultos(s.papelUsoDiarioBultos ?? DEFAULT_PAPEL_USO_DIARIO_BULTOS);
      setAzucarUsoMesBultos(s.azucarUsoMesBultos ?? DEFAULT_AZUCAR_USO_MES_BULTOS);
      setPresentations({ ...s.presentations });
      setAdjustments(s.adjustments || {});
      if (s.calculationDate) {
        setCalculationDate(s.calculationDate);
      }
      setTargetQuincenaDateOverride(s.targetQuincenaDate || null);
      setManualDaysOverride(typeof s.daysUntilQuincena === 'number' ? s.daysUntilQuincena : null);
      if (s.globalPurchaseMode) {
        setGlobalPurchaseMode(s.globalPurchaseMode);
      }
      if (s.purchaseModes) {
        setPurchaseModes(s.purchaseModes);
      }
      if (typeof s.surplusTolerancePercent === 'number') {
        setSurplusTolerancePercent(s.surplusTolerancePercent);
      }
      if (typeof s.arrozMaxSurplusKg === 'number') {
        setArrozMaxSurplusKg(s.arrozMaxSurplusKg);
      }
      setActiveSnapshotId(s.id);
      setHasParamsChanges(false);
      showSuccess(`Snapshot "${s.name}" cargado con sus parámetros estáticos originales.`);
    },
    [setAzucarUsoMesBultos]
  );

  const handleDeleteSnapshot = useCallback(
    async (id: string, name: string) => {
      if (!confirm(`¿Eliminar snapshot "${name}" del historial?`)) return;
      try {
        await dotacionSnapshotService.delete(id);
        showSuccess('Snapshot eliminado.');
        if (activeSnapshotId === id) setActiveSnapshotId(undefined);
        await loadSnapshots();
      } catch {
        showError('Error al eliminar el snapshot.');
      }
    },
    [activeSnapshotId, loadSnapshots]
  );

  const handleCopyText = useCallback(async (text: string, label: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showSuccess(`${label} copiado al portapapeles.`);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      showError('No se pudo copiar el texto al portapapeles.');
    }
  }, []);

  const handleExportPDF = useCallback(() => {
    try {
      generateDotacionPDF(result, userName || undefined);
      showSuccess('Relación de dotación generada en PDF con formato oficial Procarni.');
    } catch {
      showError('Error al generar el documento PDF.');
    }
  }, [result, userName]);

  const handleOrderCreated = useCallback(async () => {
    await loadSnapshots();
  }, [loadSnapshots]);

  const updateStock = useCallback(
    (key: keyof ConsolidatedWarehouseStock, field: 'bultos' | 'looseUnits', value: number) => {
      setStock((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          [field]: Math.max(0, value),
        },
      }));
    },
    []
  );

  return {
    selectedMonth,
    setSelectedMonth,
    selectedYear,
    setSelectedYear,
    quincena,
    setQuincena,
    employeesPC,
    employeesMA,
    setEmployeesPC,
    setEmployeesMA,
    stock,
    updateStock,
    calculationDate,
    setCalculationDate,
    targetQuincenaDateOverride,
    setTargetQuincenaDateOverride,
    manualDaysOverride,
    setManualDaysOverride,
    defaultTargetDateStr,
    targetQuincenaDate,
    autoCalculatedDays,
    daysUntilQuincena,
    adjustments,
    comedor,
    setComedor,
    finca,
    setFinca,
    papelUsoDiarioBultos,
    setPapelUsoDiarioBultos,
    azucarUsoMesBultos,
    setAzucarUsoMesBultos,
    presentations,
    setPresentations,
    globalPurchaseMode,
    setGlobalPurchaseMode,
    purchaseModes,
    setPurchaseModes,
    surplusTolerancePercent,
    setSurplusTolerancePercent,
    arrozMaxSurplusKg,
    setArrozMaxSurplusKg,
    hasParamsChanges,
    setHasParamsChanges,
    contingencyCombosPC,
    setContingencyCombosPC,
    contingencyCombosMA,
    setContingencyCombosMA,
    showAdvancedParams,
    setShowAdvancedParams,
    configActiveSection,
    setConfigActiveSection,
    isPODialogOpen,
    setIsPODialogOpen,
    snapshots,
    isLoadingSnapshots,
    activeSnapshotId,
    copiedKey,
    result,
    handleModifyAdjustment,
    handleResetAdjustments,
    handleSaveOperationalParameters,
    handleResetToSavedParameters,
    handleResetToZero,
    handleLoadExample,
    handleSaveSnapshot,
    handleLoadSnapshot,
    handleDeleteSnapshot,
    handleCopyText,
    handleExportPDF,
    handleOrderCreated,
  };
}
