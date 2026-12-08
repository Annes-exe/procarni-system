import React from 'react';
import { m } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Search,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowUpDown,
  User,
  History,
  FileText,
  ShieldCheck,
  CheckCheck,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { SortOption } from '@/utils/paymentExports';
import { usePaymentReminders } from '@/hooks/usePaymentReminders';
import { PaymentOrderCard } from '@/components/payments/PaymentOrderCard';
import { PaymentKardexTab } from '@/components/payments/PaymentKardexTab';
import { PaymentAbonoDialog } from '@/components/payments/PaymentAbonoDialog';
import { PaymentSimulatedDialogs } from '@/components/payments/PaymentSimulatedDialogs';
import { PaymentPrepagoReportDialog } from '@/components/payments/PaymentPrepagoReportDialog';

const CXP_MAINTENANCE_MODE = true;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const PaymentRemindersDashboard = () => {
  const navigate = useNavigate();
  const {
    isAdmin,
    isLoading,
    isError,
    refetch,
    isLoadingKardex,
    isErrorKardex,
    refetchKardex,
    searchTerm,
    setSearchTerm,
    sortBy,
    setSortBy,
    selectedSupplierFilter,
    setSelectedSupplierFilter,
    startDateFilter,
    setStartDateFilter,
    endDateFilter,
    setEndDateFilter,
    frequentSuppliers,
    pendingOrders,
    processedPending,
    processedPaid,
    filteredKardex,
    isAbonoDialogOpen,
    setIsAbonoDialogOpen,
    selectedOrderForAbono,
    abonoAmount,
    setAbonoAmount,
    abonoCurrency,
    setAbonoCurrency,
    abonoExchangeRate,
    setAbonoExchangeRate,
    orderCurrencyDailyRate,
    isSubmittingAbono,
    convertedAbonoPreview,
    handleOpenAbonoDialog,
    handleRegisterAbono,
    isSimulatedDialogOpen,
    setIsSimulatedDialogOpen,
    selectedOrderForSimulated,
    simulatedNotes,
    setSimulatedNotes,
    isSubmittingSimulated,
    handleOpenSimulatedDialog,
    handleExecuteSimulatedPayment,
    isBatchSimulatedDialogOpen,
    setIsBatchSimulatedDialogOpen,
    selectedOrderIdsForBatch,
    batchSimulatedNotes,
    setBatchSimulatedNotes,
    isSubmittingBatch,
    handleOpenBatchSimulatedDialog,
    handleToggleSelectOrderForBatch,
    handleSelectAllPendingForBatch,
    handleExecuteBatchSimulatedPayment,
    isPrepagoDialogOpen,
    setIsPrepagoDialogOpen,
    prepagoSort,
    setPrepagoSort,
    prepagoSupplier,
    setPrepagoSupplier,
    prepagoStartDate,
    setPrepagoStartDate,
    prepagoEndDate,
    setPrepagoEndDate,
    prepagoSearchFact,
    setPrepagoSearchFact,
    processedPrepagoOrders,
    handleExportKardexXLSX,
    handleExportKardexPDF,
    handleExportPrepagoXLSX,
    handleExportPrepagoPDF,
  } = usePaymentReminders();

  if (isError || isErrorKardex) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center bg-white/70 backdrop-blur-xl border border-red-200/50 rounded-[2rem] shadow-2xl shadow-gray-200/50 max-w-lg mx-auto my-12 space-y-5 animate-in fade-in duration-300">
        <div className="p-4 rounded-full bg-red-50 text-procarni-primary">
          <AlertCircle className="h-12 w-12 animate-pulse" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-black text-procarni-blue tracking-tight">Error de Conexión</h3>
          <p className="text-xs text-gray-500 max-w-sm font-medium italic">
            No se pudo establecer conexión con el servidor de base de datos. Por favor, verifique su acceso a internet o de
            red e intente de nuevo.
          </p>
        </div>
        <Button
          onClick={() => {
            refetch();
            refetchKardex();
          }}
          className="h-11 px-6 rounded-xl bg-procarni-primary hover:bg-red-950 text-white font-extrabold shadow-md hover:scale-[1.02] active:scale-[0.99] transition-all"
        >
          Reintentar Conexión
        </Button>
      </div>
    );
  }

  if (isLoading || isLoadingKardex) {
    return (
      <div className="space-y-8 p-2 md:p-4 max-w-full animate-pulse">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-64 bg-slate-200/80 rounded-lg" />
            <div className="h-4 w-96 bg-slate-200/80 rounded-lg" />
          </div>
          <div className="h-11 w-40 bg-slate-200/80 rounded-2xl" />
        </div>
        <div className="h-12 w-full md:w-96 bg-slate-200/80 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="border border-gray-100 rounded-[1.75rem] p-6 h-[300px] flex flex-col justify-between bg-white shadow-sm ring-1 ring-gray-100/50"
            >
              <div className="space-y-4">
                <div className="h-6 bg-slate-200/80 rounded-md w-3/4" />
                <div className="h-3 bg-slate-200/80 rounded-md w-1/2" />
              </div>
              <div className="h-10 bg-slate-200/80 rounded-xl w-full mt-4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (CXP_MAINTENANCE_MODE) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px] p-8 text-center bg-white/80 backdrop-blur-xl border border-amber-200/60 rounded-[2.5rem] shadow-2xl shadow-gray-200/50 max-w-lg mx-auto my-12 space-y-6 animate-in fade-in duration-300">
        <div className="p-5 rounded-full bg-amber-50 text-amber-600 border border-amber-100">
          <Clock className="h-12 w-12 animate-pulse" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-black text-procarni-blue tracking-tight">Módulo CXP en Mantenimiento</h3>
          <p className="text-xs text-gray-500 max-w-sm font-medium leading-relaxed">
            Las funciones del panel de Cuentas por Pagar y el registro de pagos se encuentran temporalmente pausadas mientras
            finaliza el desarrollo del módulo.
          </p>
        </div>
        <Button
          onClick={() => navigate('/')}
          className="h-11 px-6 rounded-2xl bg-procarni-blue hover:bg-procarni-dark text-white font-extrabold shadow-md hover:scale-[1.02] active:scale-[0.99] transition-all"
        >
          Volver al Inicio
        </Button>
      </div>
    );
  }

  const batchCount = selectedOrderIdsForBatch.length > 0 ? selectedOrderIdsForBatch.length : processedPending.length;

  return (
    <m.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 p-2 md:p-4 max-w-full overflow-x-hidden"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-[34px] font-black text-procarni-blue tracking-tighter flex items-center gap-3 text-balance">
            <CreditCard className="h-7 w-7 md:h-8 md:w-8 text-procarni-primary shrink-0" aria-hidden="true" />
            Control de Vencimientos y Pagos
          </h1>
          <p className="text-[13px] text-gray-500 font-medium italic font-body">
            Consulta de órdenes a crédito, abonos parciales y descarga de comprobantes.
          </p>
        </div>
        <Button
          onClick={() => setIsPrepagoDialogOpen(true)}
          className="h-11 px-5 rounded-2xl bg-procarni-primary hover:bg-red-950 text-white font-extrabold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.99] transition-all flex items-center gap-2"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Reporte Prepago
        </Button>
      </div>

      {/* Frequent Suppliers Pills */}
      {frequentSuppliers.length > 0 && (
        <div className="space-y-2.5">
          <Label className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400 flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" aria-hidden="true" /> Proveedores Frecuentes:
          </Label>
          <div className="flex flex-wrap gap-1.5 md:gap-2">
            <Button
              variant={selectedSupplierFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedSupplierFilter('all')}
              className={cn(
                'rounded-full text-xs font-bold transition-all px-3 md:px-4 shadow-sm h-9',
                selectedSupplierFilter === 'all'
                  ? 'bg-procarni-blue hover:bg-procarni-dark text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-slate-50'
              )}
            >
              Todos
            </Button>
            {frequentSuppliers.map((supplier) => (
              <Button
                key={supplier.name}
                variant={selectedSupplierFilter === supplier.name ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedSupplierFilter(supplier.name)}
                className={cn(
                  'rounded-full text-xs font-bold transition-all px-3 md:px-4 shadow-sm h-9',
                  selectedSupplierFilter === supplier.name
                    ? 'bg-procarni-blue hover:bg-procarni-dark text-white'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-slate-50'
                )}
              >
                {supplier.name} ({supplier.count})
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Search and Sorting controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <div className="relative w-full sm:max-w-md bg-white/70 backdrop-blur-xl rounded-2xl ring-1 ring-gray-200/50 shadow-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
          <Input
            aria-label="Buscar por proveedor u orden"
            type="text"
            placeholder="Buscar por proveedor u orden (OC-...)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-11 border-none focus-visible:ring-2 focus-visible:ring-procarni-primary/20 rounded-2xl bg-transparent text-sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto">
          <div className="flex items-center gap-2">
            <Label htmlFor="cxp-start-date" className="text-xs font-bold text-gray-400 uppercase tracking-widest shrink-0">
              Desde:
            </Label>
            <Input
              id="cxp-start-date"
              type="date"
              value={startDateFilter}
              onChange={(e) => setStartDateFilter(e.target.value)}
              className="h-11 bg-white border-gray-200 rounded-xl text-xs font-semibold text-gray-600 shadow-sm focus:ring-procarni-primary/20 w-full sm:w-auto"
            />
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="cxp-end-date" className="text-xs font-bold text-gray-400 uppercase tracking-widest shrink-0">
              Hasta:
            </Label>
            <Input
              id="cxp-end-date"
              type="date"
              value={endDateFilter}
              onChange={(e) => setEndDateFilter(e.target.value)}
              className="h-11 bg-white border-gray-200 rounded-xl text-xs font-semibold text-gray-600 shadow-sm focus:ring-procarni-primary/20 w-full sm:w-auto"
            />
          </div>

          <div className="flex items-center gap-2">
            <Label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1 shrink-0">
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" /> Ordenar:
            </Label>
            <Select value={sortBy} onValueChange={(val: SortOption) => setSortBy(val)}>
              <SelectTrigger aria-label="Ordenar por" className="w-full sm:w-[160px] h-11 bg-white border-gray-200 rounded-xl text-xs font-extrabold text-gray-600 shadow-sm focus:ring-procarni-primary/20">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-gray-200">
                <SelectItem value="urgency" className="text-xs font-medium">
                  Más urgentes primero
                </SelectItem>
                <SelectItem value="date_desc" className="text-xs font-medium">
                  Recientes primero
                </SelectItem>
                <SelectItem value="number_asc" className="text-xs font-medium">
                  Número (Asc)
                </SelectItem>
                <SelectItem value="number_desc" className="text-xs font-medium">
                  Número (Desc)
                </SelectItem>
                <SelectItem value="value_desc" className="text-xs font-medium">
                  Mayor valor
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Main Tabs Container */}
      <Tabs defaultValue="pending" className="space-y-6">
        <TabsList className="bg-gray-100/80 p-1 rounded-2xl h-auto flex flex-col md:flex-row border border-gray-200/30 gap-1 overflow-hidden">
          <TabsTrigger
            value="pending"
            className="rounded-xl px-4 py-2.5 text-xs md:text-sm font-extrabold tracking-tight data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm w-full md:w-auto justify-start md:justify-center"
          >
            <Clock className="h-4 w-4 mr-2 text-amber-500 shrink-0" aria-hidden="true" />
            Pendientes de Pago ({processedPending.length})
          </TabsTrigger>
          <TabsTrigger
            value="paid"
            className="rounded-xl px-4 py-2.5 text-xs md:text-sm font-extrabold tracking-tight data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm w-full md:w-auto justify-start md:justify-center"
          >
            <CheckCircle2 className="h-4 w-4 mr-2 text-green-500 shrink-0" aria-hidden="true" />
            Pagadas recientemente ({processedPaid.length})
          </TabsTrigger>
          <TabsTrigger
            value="kardex"
            className="rounded-xl px-4 py-2.5 text-xs md:text-sm font-extrabold tracking-tight data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm w-full md:w-auto justify-start md:justify-center"
          >
            <History className="h-4 w-4 mr-2 text-indigo-500 shrink-0" aria-hidden="true" />
            Historial de Pagos ({filteredKardex.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Pending */}
        <TabsContent value="pending" className="mt-0 outline-none">
          {isAdmin && processedPending.length > 0 && (
            <div className="mb-6 p-4 md:p-5 rounded-3xl bg-amber-50/70 border border-amber-200/80 backdrop-blur-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-800 shrink-0">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-amber-950 flex items-center gap-2">
                    Administración: Solución Transitoria CXP
                  </h4>
                  <p className="text-xs text-amber-800 font-medium">
                    Mientras el módulo de CXP finaliza su desarrollo, puedes regularizar la acumulación de cuentas pendientes
                    realizando un pago simulado por sistema con etiqueta de trazabilidad.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto shrink-0 justify-end">
                <Button
                  onClick={handleSelectAllPendingForBatch}
                  size="sm"
                  variant="outline"
                  className="h-10 text-xs font-extrabold rounded-xl border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                >
                  {selectedOrderIdsForBatch.length === processedPending.length ? (
                    <>
                      <Square className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Deseleccionar Todas
                    </>
                  ) : (
                    <>
                      <CheckSquare className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Seleccionar Todas (
                      {processedPending.length})
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleOpenBatchSimulatedDialog}
                  size="sm"
                  className="h-10 text-xs font-extrabold rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-md hover:scale-[1.02] transition-all px-4"
                >
                  <CheckCheck className="h-4 w-4 mr-1.5" aria-hidden="true" />
                  Liquidación Masiva ({batchCount})
                </Button>
              </div>
            </div>
          )}

          {processedPending.length === 0 ? (
            <Card className="p-12 text-center border-dashed border-gray-200 bg-white/50 rounded-[2rem] shadow-none flex flex-col items-center justify-center">
              <AlertCircle className="h-10 w-10 text-gray-300 mb-3" aria-hidden="true" />
              <p className="text-gray-500 text-sm font-bold">No se encontraron órdenes de pago pendientes.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {processedPending.map((order) => (
                <PaymentOrderCard
                  key={order.id}
                  order={order}
                  isAdmin={isAdmin}
                  isSelectedForBatch={selectedOrderIdsForBatch.includes(order.id)}
                  onToggleSelectForBatch={handleToggleSelectOrderForBatch}
                  onOpenAbonoDialog={handleOpenAbonoDialog}
                  onOpenSimulatedDialog={handleOpenSimulatedDialog}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Paid */}
        <TabsContent value="paid" className="mt-0 outline-none">
          {processedPaid.length === 0 ? (
            <Card className="p-12 text-center border-dashed border-gray-200 bg-white/50 rounded-[2rem] shadow-none flex flex-col items-center justify-center">
              <AlertCircle className="h-10 w-10 text-gray-300 mb-3" aria-hidden="true" />
              <p className="text-gray-500 text-sm font-bold">No se encontraron órdenes pagadas recientemente.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {processedPaid.map((order) => (
                <PaymentOrderCard
                  key={order.id}
                  order={order}
                  isAdmin={isAdmin}
                  isSelectedForBatch={selectedOrderIdsForBatch.includes(order.id)}
                  onToggleSelectForBatch={handleToggleSelectOrderForBatch}
                  onOpenAbonoDialog={handleOpenAbonoDialog}
                  onOpenSimulatedDialog={handleOpenSimulatedDialog}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 3: Kardex Ledger */}
        <TabsContent value="kardex" className="mt-0 outline-none space-y-4">
          <PaymentKardexTab
            filteredKardex={filteredKardex}
            isLoading={isLoadingKardex || isLoading}
            onExportXLSX={handleExportKardexXLSX}
            onExportPDF={handleExportKardexPDF}
          />
        </TabsContent>
      </Tabs>

      <PaymentAbonoDialog
        open={isAbonoDialogOpen}
        onOpenChange={setIsAbonoDialogOpen}
        selectedOrder={selectedOrderForAbono}
        abonoCurrency={abonoCurrency}
        setAbonoCurrency={setAbonoCurrency}
        abonoAmount={abonoAmount}
        setAbonoAmount={setAbonoAmount}
        abonoExchangeRate={abonoExchangeRate}
        setAbonoExchangeRate={setAbonoExchangeRate}
        orderCurrencyDailyRate={orderCurrencyDailyRate}
        convertedAbonoPreview={convertedAbonoPreview}
        isSubmitting={isSubmittingAbono}
        onSubmit={handleRegisterAbono}
      />

      <PaymentSimulatedDialogs
        isSimulatedDialogOpen={isSimulatedDialogOpen}
        setIsSimulatedDialogOpen={setIsSimulatedDialogOpen}
        selectedOrderForSimulated={selectedOrderForSimulated}
        simulatedNotes={simulatedNotes}
        setSimulatedNotes={setSimulatedNotes}
        isSubmittingSimulated={isSubmittingSimulated}
        onExecuteSimulatedPayment={handleExecuteSimulatedPayment}
        isBatchSimulatedDialogOpen={isBatchSimulatedDialogOpen}
        setIsBatchSimulatedDialogOpen={setIsBatchSimulatedDialogOpen}
        batchCount={batchCount}
        batchSimulatedNotes={batchSimulatedNotes}
        setBatchSimulatedNotes={setBatchSimulatedNotes}
        isSubmittingBatch={isSubmittingBatch}
        onExecuteBatchSimulatedPayment={handleExecuteBatchSimulatedPayment}
      />

      <PaymentPrepagoReportDialog
        open={isPrepagoDialogOpen}
        onOpenChange={setIsPrepagoDialogOpen}
        prepagoSort={prepagoSort}
        setPrepagoSort={setPrepagoSort}
        prepagoSupplier={prepagoSupplier}
        setPrepagoSupplier={setPrepagoSupplier}
        prepagoStartDate={prepagoStartDate}
        setPrepagoStartDate={setPrepagoStartDate}
        prepagoEndDate={prepagoEndDate}
        setPrepagoEndDate={setPrepagoEndDate}
        prepagoSearchFact={prepagoSearchFact}
        setPrepagoSearchFact={setPrepagoSearchFact}
        pendingOrders={pendingOrders}
        processedPrepagoOrders={processedPrepagoOrders}
        onExportXLSX={handleExportPrepagoXLSX}
        onExportPDF={handleExportPrepagoPDF}
      />
    </m.div>
  );
};

export default PaymentRemindersDashboard;
