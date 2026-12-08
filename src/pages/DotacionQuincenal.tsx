import React from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { RotateCcw, History } from 'lucide-react';
import { DotacionGeneratePODialog } from '@/components/DotacionGeneratePODialog';
import { useDotacionQuincenal } from '@/hooks/useDotacionQuincenal';
import { DotacionHeader } from '@/components/dotacion/DotacionHeader';
import { DotacionKpiCards } from '@/components/dotacion/DotacionKpiCards';
import { DotacionInputsBento } from '@/components/dotacion/DotacionInputsBento';
import { DotacionAdvancedConfig } from '@/components/dotacion/DotacionAdvancedConfig';
import { DotacionConsolidatedTab } from '@/components/dotacion/DotacionConsolidatedTab';
import { DotacionCompanyTab } from '@/components/dotacion/DotacionCompanyTab';
import { DotacionMessagesTab } from '@/components/dotacion/DotacionMessagesTab';
import { DotacionHistoryTab } from '@/components/dotacion/DotacionHistoryTab';

export default function DotacionQuincenal() {
  const {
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
  } = useDotacionQuincenal();

  return (
    <div className="w-full max-w-7xl mx-auto px-0 sm:px-4 md:px-8 py-1 sm:py-4 space-y-3.5 sm:space-y-6 pb-20 min-w-0 overflow-x-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
      <DotacionHeader
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        quincena={quincena}
        setQuincena={setQuincena}
        globalPurchaseMode={globalPurchaseMode}
        setGlobalPurchaseMode={setGlobalPurchaseMode}
        setPurchaseModes={setPurchaseModes}
        onLoadExample={handleLoadExample}
        onResetToZero={handleResetToZero}
        onSaveSnapshot={handleSaveSnapshot}
        onOpenPODialog={() => setIsPODialogOpen(true)}
        onExportPDF={handleExportPDF}
      />

      <DotacionKpiCards result={result} />

      <DotacionInputsBento
        quincena={quincena}
        employeesPC={employeesPC}
        employeesMA={employeesMA}
        setEmployeesPC={setEmployeesPC}
        setEmployeesMA={setEmployeesMA}
        calculationDate={calculationDate}
        setCalculationDate={setCalculationDate}
        targetQuincenaDate={targetQuincenaDate}
        targetQuincenaDateOverride={targetQuincenaDateOverride}
        setTargetQuincenaDateOverride={setTargetQuincenaDateOverride}
        manualDaysOverride={manualDaysOverride}
        setManualDaysOverride={setManualDaysOverride}
        autoCalculatedDays={autoCalculatedDays}
        daysUntilQuincena={daysUntilQuincena}
        stock={stock}
        updateStock={updateStock}
        presentations={presentations}
        result={result}
      />

      <DotacionAdvancedConfig
        showAdvancedParams={showAdvancedParams}
        setShowAdvancedParams={setShowAdvancedParams}
        hasParamsChanges={hasParamsChanges}
        setHasParamsChanges={setHasParamsChanges}
        configActiveSection={configActiveSection}
        setConfigActiveSection={setConfigActiveSection}
        onResetToSavedParameters={handleResetToSavedParameters}
        onSaveOperationalParameters={handleSaveOperationalParameters}
        finca={finca}
        setFinca={setFinca}
        comedor={comedor}
        setComedor={setComedor}
        papelUsoDiarioBultos={papelUsoDiarioBultos}
        setPapelUsoDiarioBultos={setPapelUsoDiarioBultos}
        azucarUsoMesBultos={azucarUsoMesBultos}
        setAzucarUsoMesBultos={setAzucarUsoMesBultos}
        presentations={presentations}
        setPresentations={setPresentations}
        globalPurchaseMode={globalPurchaseMode}
        setGlobalPurchaseMode={setGlobalPurchaseMode}
        surplusTolerancePercent={surplusTolerancePercent}
        setSurplusTolerancePercent={setSurplusTolerancePercent}
        arrozMaxSurplusKg={arrozMaxSurplusKg}
        setArrozMaxSurplusKg={setArrozMaxSurplusKg}
        contingencyCombosPC={contingencyCombosPC}
        setContingencyCombosPC={setContingencyCombosPC}
        contingencyCombosMA={contingencyCombosMA}
        setContingencyCombosMA={setContingencyCombosMA}
        employeesPC={employeesPC}
        employeesMA={employeesMA}
      />

      <Tabs defaultValue="consolidado" className="w-full max-w-full min-w-0 space-y-3.5 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-200 pb-2 min-w-0">
          <div className="w-full max-w-full min-w-0 overflow-x-auto no-scrollbar">
            <TabsList className="bg-slate-100 p-1 rounded-xl inline-flex min-w-max h-auto min-h-[38px]">
              <TabsTrigger value="consolidado" className="text-xs font-bold px-2.5 py-1.5 rounded-lg shrink-0">
                Consolidado ({result.totalGlobalBultos} b)
              </TabsTrigger>
              <TabsTrigger value="pc" className="text-xs font-bold px-2.5 py-1.5 rounded-lg shrink-0">
                PC ({result.pc.totalBultos} b)
              </TabsTrigger>
              <TabsTrigger value="ma" className="text-xs font-bold px-2.5 py-1.5 rounded-lg shrink-0">
                MA ({result.ma.totalBultos} b)
              </TabsTrigger>
              <TabsTrigger value="mensajes" className="text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 shrink-0">
                <span>Mensajes</span>
                <Badge
                  variant="secondary"
                  className="px-1 py-0 text-[9px] bg-procarni-primary/10 text-procarni-primary font-bold"
                >
                  WhatsApp
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="historial" className="text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 shrink-0">
                <History className="w-3 h-3" aria-hidden="true" />
                <span>Historial</span>
                {snapshots.length > 0 && (
                  <Badge variant="secondary" className="px-1 py-0 text-[9px] bg-slate-200 text-slate-800 font-bold">
                    {snapshots.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          {Object.keys(adjustments).some((k) => adjustments[k].pc !== 0 || adjustments[k].ma !== 0) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetAdjustments}
              className="h-8 sm:h-7 text-xs text-amber-700 hover:bg-amber-50 font-semibold self-start sm:self-auto shrink-0"
            >
              <RotateCcw className="w-3 h-3 mr-1" aria-hidden="true" />
              Restablecer Ajustes Manuales
            </Button>
          )}
        </div>

        <TabsContent value="consolidado" className="space-y-4 mt-0 min-w-0">
          <DotacionConsolidatedTab
            result={result}
            comedor={comedor}
            finca={finca}
            papelUsoDiarioBultos={papelUsoDiarioBultos}
            azucarUsoMesBultos={azucarUsoMesBultos}
            presentations={presentations}
            employeesPC={employeesPC}
            employeesMA={employeesMA}
            onModifyAdjustment={handleModifyAdjustment}
          />
        </TabsContent>

        <TabsContent value="pc" className="space-y-4 mt-0 min-w-0">
          <DotacionCompanyTab
            company="pc"
            companyName="Productos Cárnicos"
            data={result.pc}
            onModifyAdjustment={handleModifyAdjustment}
          />
        </TabsContent>

        <TabsContent value="ma" className="space-y-4 mt-0 min-w-0">
          <DotacionCompanyTab
            company="ma"
            companyName="Montano Antilia"
            data={result.ma}
            onModifyAdjustment={handleModifyAdjustment}
          />
        </TabsContent>

        <TabsContent value="mensajes" className="space-y-6 mt-0">
          <DotacionMessagesTab result={result} copiedKey={copiedKey} onCopyText={handleCopyText} />
        </TabsContent>

        <TabsContent value="historial" className="space-y-4 mt-0">
          <DotacionHistoryTab
            snapshots={snapshots}
            activeSnapshotId={activeSnapshotId}
            onRefresh={handleOrderCreated}
            onLoadSnapshot={handleLoadSnapshot}
            onDeleteSnapshot={handleDeleteSnapshot}
          />
        </TabsContent>
      </Tabs>

      <DotacionGeneratePODialog
        open={isPODialogOpen}
        onOpenChange={setIsPODialogOpen}
        result={result}
        snapshotId={activeSnapshotId}
        onOrderCreated={handleOrderCreated}
      />
    </div>
  );
}
