import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, AlertTriangle, Tag, Package, FileText, CreditCard, AlertCircle } from 'lucide-react';
import { isGenericRif } from '@/utils/validators';
import { cn } from '@/lib/utils';
import MaterialCreationDialog from '@/components/MaterialCreationDialog';
import { useSupplierDetails } from '@/hooks/useSupplierDetails';
import { SupplierProfileForm } from '@/components/suppliers/SupplierProfileForm';
import { SupplierSidebarActions } from '@/components/suppliers/SupplierSidebarActions';
import { SupplierMaterialsSection } from '@/components/suppliers/SupplierMaterialsSection';
import { SupplierHistoryTabs } from '@/components/suppliers/SupplierHistoryTabs';
import { SupplierMaterialAssociationModal } from '@/components/suppliers/SupplierMaterialAssociationModal';
import { FichaTecnicaViewerModal } from '@/components/suppliers/FichaTecnicaViewerModal';

const SupplierDetails = () => {
  const {
    isNew,
    isMobile,
    navigate,
    supplier,
    isLoadingSupplier,
    purchaseOrders,
    serviceOrders,
    categories,
    municipalitiesFlat,
    stats,
    name,
    setName,
    rif,
    setRif,
    email,
    setEmail,
    phone,
    setPhone,
    phone2,
    setPhone2,
    instagram,
    setInstagram,
    website,
    setWebsite,
    address,
    handleAddressChange,
    state,
    setState,
    city,
    setCity,
    rubros,
    setRubros,
    openLocationPopover,
    setOpenLocationPopover,
    paymentTerms,
    handlePaymentTermsChange,
    customPaymentTerms,
    setCustomPaymentTerms,
    creditDays,
    setCreditDays,
    isActive,
    setIsActive,
    alertComment,
    setAlertComment,
    isSaving,
    handleSaveChanges,
    searchTerm,
    setSearchTerm,
    materialPage,
    setMaterialPage,
    totalMaterialPages,
    filteredMaterials,
    paginatedMaterials,
    handleRemoveSingleMaterial,
    isViewerOpen,
    setIsViewerOpen,
    currentFichaUrl,
    currentFichaTitle,
    imageZoom,
    setImageZoom,
    imageRotation,
    setImageRotation,
    handleViewFicha,
    searchPO,
    setSearchPO,
    searchSO,
    setSearchSO,
    searchPriceHistory,
    setSearchPriceHistory,
    searchSuggested,
    setSearchSuggested,
    filteredPurchaseOrders,
    filteredServiceOrders,
    priceAnalysisByMaterial,
    filteredPriceAnalysis,
    suggestedMaterials,
    filteredSuggestedMaterials,
    selectedSuggestIds,
    setSelectedSuggestIds,
    toggleSuggestSelection,
    handleGenerateOCFromSuggestions,
    isAddMaterialOpen,
    setIsAddMaterialOpen,
    materialSearchQuery,
    setMaterialSearchQuery,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    allCatalogMaterials,
    selectedMaterialIds,
    setSelectedMaterialIds,
    isAssociating,
    isMaterialCreationDialogOpen,
    setIsMaterialCreationDialogOpen,
    handleOpenAddMaterial,
    handleMaterialCreatedFromDialog,
    handleSaveMaterialAssociations,
  } = useSupplierDetails();

  if (isLoadingSupplier) {
    return (
      <div className="container mx-auto p-6 lg:p-8 space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-4 w-72" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <Skeleton className="h-44 rounded-[2rem]" />
          <Skeleton className="h-44 rounded-[2rem]" />
          <Skeleton className="h-44 rounded-[2rem]" />
        </div>
      </div>
    );
  }

  if (!supplier && !isNew) {
    return (
      <div className="container mx-auto p-6 lg:p-8 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <AlertCircle className="h-12 w-12 text-procarni-primary animate-bounce" aria-hidden="true" />
        <h2 className="text-xl font-bold text-procarni-dark">Proveedor no encontrado</h2>
        <p className="text-sm text-gray-500">El ID especificado no corresponde a ningún proveedor registrado.</p>
        <Button
          onClick={() => navigate('/supplier-management')}
          className="bg-procarni-blue hover:bg-procarni-blue/90 text-white rounded-xl active:scale-95 transition-all"
        >
          Volver a Proveedores
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-full -m-6 p-6 lg:-m-8 lg:p-8 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-surface selection:bg-primary-fixed selection:text-on-primary-fixed">
      <div className="container mx-auto space-y-8 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-300">
        {/* Back navigation */}
        <button
          type="button"
          onClick={() => navigate('/supplier-management')}
          className="group flex items-center gap-2 text-sm font-bold text-procarni-blue hover:text-procarni-primary transition-all duration-300"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" aria-hidden="true" />
          <span>Volver a Gestión de Proveedores</span>
        </button>

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200/50 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3 flex-wrap">
              {!isNew && (
                <span className="font-mono font-bold text-sm text-procarni-dark bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                  {supplier?.code || 'SIN CÓDIGO'}
                </span>
              )}
              <Badge
                variant="outline"
                className={cn(
                  'font-bold text-xs border px-2.5 py-0.5',
                  isActive
                    ? 'bg-emerald-50 text-procarni-secondary border-procarni-secondary/20'
                    : 'bg-red-50 text-procarni-primary border-procarni-primary/20'
                )}
              >
                {isActive ? 'Activo' : 'Inactivo'}
              </Badge>
              {!isNew && isGenericRif(supplier?.rif || '') && (
                <Badge variant="outline" className="bg-amber-50 text-procarni-alert border-procarni-alert/30 font-bold text-xs">
                  <AlertTriangle className="h-3 w-3 mr-1" aria-hidden="true" /> RIF Pendiente
                </Badge>
              )}
              {rubros && (
                <span className="font-semibold text-xs text-slate-600 bg-slate-100/90 px-3 py-1 rounded-lg border border-slate-200/80 flex items-center gap-1.5">
                  <Tag className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span>{rubros}</span>
                </span>
              )}
            </div>
            <h1 className="text-[34px] font-black text-procarni-blue tracking-tight leading-tight mt-2 text-balance">
              {isNew ? 'Añadir Nuevo Proveedor' : name || 'Detalles del Proveedor'}
            </h1>
            {!isNew && supplier?.id && (
              <p className="text-[13px] text-gray-500 font-medium italic">ID de catálogo: {supplier.id}</p>
            )}
          </div>
        </div>

        {/* Operational Alert Notice if present */}
        {!isNew && supplier?.alert_comment && (
          <div className="p-4 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-3 shadow-sm animate-in fade-in">
            <AlertTriangle className="h-5 w-5 text-procarni-alert shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-amber-900 uppercase tracking-wider text-[10px]">Alerta / Aviso Operativo</p>
              <p className="text-amber-800 font-medium leading-relaxed">{supplier.alert_comment}</p>
            </div>
          </div>
        )}

        {/* KPI Bar */}
        {!isNew && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none bg-white/70 backdrop-blur-xl ring-1 ring-white/60 shadow-2xl shadow-gray-200/50 rounded-[2rem] p-1.5 transition-all duration-300 hover:scale-[1.01]">
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 rounded-2xl bg-emerald-50 text-procarni-secondary">
                    <Package className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Materiales Habilitados</p>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-[36px] font-black tracking-tighter text-procarni-dark">
                      {stats.materialsCount}
                    </span>
                    <span className="text-gray-500 font-bold text-sm uppercase">ÍTEMS</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">Productos vinculados en catálogo</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none bg-white/70 backdrop-blur-xl ring-1 ring-white/60 shadow-2xl shadow-gray-200/50 rounded-[2rem] p-1.5 transition-all duration-300 hover:scale-[1.01]">
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 rounded-2xl bg-procarni-blue/10 text-procarni-blue">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Órdenes Generadas</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-[36px] font-black tracking-tighter text-procarni-dark">
                      {stats.totalOrdersCount}
                    </span>
                    <Badge
                      variant="outline"
                      className="bg-blue-50 text-procarni-blue border-procarni-blue/20 text-[10px] font-bold"
                    >
                      {stats.approvedOrdersCount} Aprobadas
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">Total de OCs y OSs registradas</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none bg-white/70 backdrop-blur-xl ring-1 ring-white/60 shadow-2xl shadow-gray-200/50 rounded-[2rem] p-1.5 transition-all duration-300 hover:scale-[1.01]">
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 rounded-2xl bg-amber-50 text-procarni-alert">
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Condición Comercial</p>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-[36px] font-black tracking-tighter text-procarni-dark">{stats.creditDays}</span>
                    <span className="text-gray-500 font-bold text-sm uppercase">DÍAS CRÉDITO</span>
                  </div>
                  <p className="text-xs text-slate-500 font-semibold mt-2">
                    Términos: <span className="text-procarni-dark">{stats.paymentTerms}</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Layout Grid */}
        <div className="grid grid-cols-12 gap-8">
          <SupplierProfileForm
            isNew={isNew}
            supplierId={supplier?.id}
            supplierName={name || supplier?.name}
            name={name}
            setName={setName}
            rif={rif}
            setRif={setRif}
            email={email}
            setEmail={setEmail}
            phone={phone}
            setPhone={setPhone}
            phone2={phone2}
            setPhone2={setPhone2}
            instagram={instagram}
            setInstagram={setInstagram}
            website={website}
            setWebsite={setWebsite}
            address={address}
            onAddressChange={handleAddressChange}
            state={state}
            setState={setState}
            city={city}
            setCity={setCity}
            rubros={rubros}
            setRubros={setRubros}
            openLocationPopover={openLocationPopover}
            setOpenLocationPopover={setOpenLocationPopover}
            municipalitiesFlat={municipalitiesFlat}
            paymentTerms={paymentTerms}
            onPaymentTermsChange={handlePaymentTermsChange}
            customPaymentTerms={customPaymentTerms}
            setCustomPaymentTerms={setCustomPaymentTerms}
            creditDays={creditDays}
            setCreditDays={setCreditDays}
            isActive={isActive}
            setIsActive={setIsActive}
            alertComment={alertComment}
            setAlertComment={setAlertComment}
          />

          <SupplierSidebarActions
            isNew={isNew}
            isSaving={isSaving}
            supplier={supplier}
            phone={phone}
            phone2={phone2}
            email={email}
            website={website}
            instagram={instagram}
            onSaveChanges={handleSaveChanges}
          />
        </div>

        {/* FILA 2: MATERIALES SUMINISTRADOS */}
        {!isNew && (
          <SupplierMaterialsSection
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            filteredMaterials={filteredMaterials}
            paginatedMaterials={paginatedMaterials}
            materialPage={materialPage}
            setMaterialPage={setMaterialPage}
            totalMaterialPages={totalMaterialPages}
            onOpenAddMaterial={handleOpenAddMaterial}
            onViewFicha={handleViewFicha}
            onRemoveSingleMaterial={handleRemoveSingleMaterial}
          />
        )}

        {/* FILA 3: PESTAÑAS DE HISTORIAL Y ANÁLISIS + AUDITORÍA */}
        {!isNew && (
          <SupplierHistoryTabs
            supplier={supplier}
            purchaseOrders={purchaseOrders}
            serviceOrders={serviceOrders}
            filteredPurchaseOrders={filteredPurchaseOrders}
            filteredServiceOrders={filteredServiceOrders}
            priceAnalysisByMaterial={priceAnalysisByMaterial}
            filteredPriceAnalysis={filteredPriceAnalysis}
            suggestedMaterials={suggestedMaterials}
            filteredSuggestedMaterials={filteredSuggestedMaterials}
            searchPO={searchPO}
            setSearchPO={setSearchPO}
            searchSO={searchSO}
            setSearchSO={setSearchSO}
            searchPriceHistory={searchPriceHistory}
            setSearchPriceHistory={setSearchPriceHistory}
            searchSuggested={searchSuggested}
            setSearchSuggested={setSearchSuggested}
            selectedSuggestIds={selectedSuggestIds}
            setSelectedSuggestIds={setSelectedSuggestIds}
            toggleSuggestSelection={toggleSuggestSelection}
            onGenerateOCFromSuggestions={handleGenerateOCFromSuggestions}
          />
        )}
      </div>

      <SupplierMaterialAssociationModal
        open={isAddMaterialOpen}
        onOpenChange={setIsAddMaterialOpen}
        materialSearchQuery={materialSearchQuery}
        setMaterialSearchQuery={setMaterialSearchQuery}
        selectedCategoryFilter={selectedCategoryFilter}
        setSelectedCategoryFilter={setSelectedCategoryFilter}
        categories={categories}
        allCatalogMaterials={allCatalogMaterials}
        selectedMaterialIds={selectedMaterialIds}
        setSelectedMaterialIds={setSelectedMaterialIds}
        isAssociating={isAssociating}
        onSave={handleSaveMaterialAssociations}
        onOpenCreateMaterial={() => setIsMaterialCreationDialogOpen(true)}
      />

      <FichaTecnicaViewerModal
        open={isViewerOpen}
        onOpenChange={setIsViewerOpen}
        url={currentFichaUrl}
        title={currentFichaTitle}
        imageZoom={imageZoom}
        setImageZoom={setImageZoom}
        imageRotation={imageRotation}
        setImageRotation={setImageRotation}
        isMobile={isMobile}
      />

      <MaterialCreationDialog
        isOpen={isMaterialCreationDialogOpen}
        onClose={() => setIsMaterialCreationDialogOpen(false)}
        onMaterialCreated={handleMaterialCreatedFromDialog}
        supplierId={supplier?.id}
        supplierName={supplier?.name}
        initialName={materialSearchQuery}
      />
    </div>
  );
};

export default SupplierDetails;
