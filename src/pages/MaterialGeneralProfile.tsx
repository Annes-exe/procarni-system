import React from 'react';
import { ArrowLeft, DollarSign, TrendingUp, Truck, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  CATEGORY_COLORS,
  fmt,
  useMaterialGeneralProfile,
} from '@/hooks/useMaterialGeneralProfile';
import { MaterialConfigForm } from '@/components/materials/MaterialConfigForm';
import { MaterialTablesSection } from '@/components/materials/MaterialTablesSection';
import { MaterialSidebarAndHistory } from '@/components/materials/MaterialSidebarAndHistory';
import { MaterialSupplierAssociationModal } from '@/components/materials/MaterialSupplierAssociationModal';

const MaterialGeneralProfile: React.FC = () => {
  const {
    isNew,
    navigate,
    material,
    isLoadingMaterial,
    categories,
    isLoadingCategories,
    suppliers,
    isLoadingSuppliers,
    priceHistory,
    filteredPriceHistory,
    refetchPriceHistory,
    isFetchingPriceHistory,
    materialPOs,
    isLoadingPOs,
    filterPeriod,
    setFilterPeriod,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    handleDownloadPriceHistoryPDF,
    materialName,
    setMaterialName,
    selectedCategory,
    setSelectedCategory,
    selectedUnitId,
    setSelectedUnitId,
    filteredUnits,
    isActive,
    setIsActive,
    isExempt,
    setIsExempt,
    selectedParentId,
    setSelectedParentId,
    selectedParentName,
    setSelectedParentName,
    isMasterLocal,
    setIsMasterLocal,
    showSearch,
    setShowSearch,
    nameProvided,
    setNameProvided,
    color,
    setColor,
    brand,
    setBrand,
    specialStructure,
    setSpecialStructure,
    tripaTipo,
    setTripaTipo,
    tripaMedida,
    setTripaMedida,
    tripaColor,
    setTripaColor,
    tripaMetros,
    setTripaMetros,
    tripaVariaciones,
    setTripaVariaciones,
    btPrefix,
    setBtPrefix,
    btTipo,
    setBtTipo,
    btVariaciones,
    setBtVariaciones,
    btMedidaValor,
    setBtMedidaValor,
    btMedidaUnidad,
    setBtMedidaUnidad,
    btColor,
    setBtColor,
    btMicra,
    setBtMicra,
    btUso,
    setBtUso,
    isSaving,
    isHistoryOpen,
    setIsHistoryOpen,
    activeHistoryTab,
    setActiveHistoryTab,
    isAddSupplierOpen,
    setIsAddSupplierOpen,
    supplierSearchQuery,
    setSupplierSearchQuery,
    filteredSuppliers,
    selectedSupplierIds,
    setSelectedSupplierIds,
    isAssociating,
    handleOpenAddSupplier,
    handleSaveSupplierAssociations,
    fetchMasterMaterials,
    purchaseStats,
    handleSaveChanges,
    handleGenerarOrdenCompra,
  } = useMaterialGeneralProfile();

  if (isLoadingMaterial) {
    return (
      <div className="container mx-auto p-6 lg:p-8 space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-4 w-72" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <Skeleton className="h-48 rounded-[2rem]" />
          <Skeleton className="h-48 rounded-[2rem]" />
          <Skeleton className="h-48 rounded-[2rem]" />
        </div>
      </div>
    );
  }

  if (!material && !isNew) {
    return (
      <div className="container mx-auto p-6 lg:p-8 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <AlertCircle className="h-12 w-12 text-procarni-primary animate-bounce" aria-hidden="true" />
        <h2 className="text-xl font-bold text-procarni-dark">Ítem no encontrado</h2>
        <p className="text-sm text-gray-500 text-pretty">
          El ID especificado no corresponde a ningún material en el catálogo.
        </p>
        <Button
          onClick={() => navigate('/material-management')}
          className="bg-procarni-blue hover:bg-procarni-blue/90 text-white rounded-xl active:scale-95 transition-all"
        >
          Volver a Catálogo
        </Button>
      </div>
    );
  }

  const categoryColor = CATEGORY_COLORS[selectedCategory.toUpperCase()] || {
    bg: 'bg-slate-100',
    text: 'text-procarni-dark',
    border: 'border-slate-200',
  };

  return (
    <div className="min-h-full -m-6 p-6 lg:-m-8 lg:p-8 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-surface selection:bg-primary-fixed selection:text-on-primary-fixed">
      <div className="container mx-auto space-y-8 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-300">
        {/* Back navigation */}
        <button
          type="button"
          onClick={() => navigate('/material-management')}
          className="group flex items-center gap-2 text-sm font-bold text-procarni-blue hover:text-procarni-primary transition-all duration-300 min-h-[44px]"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" aria-hidden="true" />
          <span>Volver a Catálogo</span>
        </button>

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200/50 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3 flex-wrap">
              {!isNew && material && (
                <span className="font-mono font-bold text-sm text-procarni-dark bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                  {material.code || 'SIN CÓDIGO'}
                </span>
              )}
              <Badge
                variant="outline"
                className={cn(
                  'font-bold text-xs border px-2.5 py-0.5',
                  categoryColor.bg,
                  categoryColor.text,
                  categoryColor.border
                )}
              >
                {selectedCategory || 'Sin Categoría'}
              </Badge>
              {!isNew && material?.status === 'archived' && (
                <Badge
                  variant="outline"
                  className="bg-red-50 text-procarni-primary border-procarni-primary/20 font-bold"
                >
                  Inactivo / Archivado
                </Badge>
              )}
            </div>
            <h1 className="text-[34px] font-black text-procarni-blue tracking-tight leading-tight mt-2 text-balance">
              {isNew ? 'Añadir Nuevo Material' : materialName || 'Detalles del Ítem'}
            </h1>
            {!isNew && material && (
              <p className="text-[13px] text-gray-500 font-medium italic">
                ID de catálogo: {material.id}
              </p>
            )}
          </div>
        </div>

        {/* KPI Bar */}
        {!isNew && material && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Proveedores Vinculados */}
            <Card className="border-none bg-white/70 backdrop-blur-xl ring-1 ring-white/60 shadow-2xl shadow-gray-200/50 rounded-[2rem] p-1.5 transition-all duration-300 hover:scale-[1.01]">
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 rounded-2xl bg-emerald-50 text-procarni-secondary">
                    <Truck className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                    Proveedores Vinculados
                  </p>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-[36px] font-black tracking-tighter text-procarni-dark tabular-nums">
                      {suppliers.length}
                    </span>
                    <span className="text-gray-500 font-bold text-sm uppercase">PROV</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    Proveedores que suministran este material
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Último Costo */}
            <Card className="border-none bg-white/70 backdrop-blur-xl ring-1 ring-white/60 shadow-2xl shadow-gray-200/50 rounded-[2rem] p-1.5 transition-all duration-300 hover:scale-[1.01]">
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 rounded-2xl bg-procarni-blue/10 text-procarni-blue">
                    <DollarSign className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                    Último Costo Registrado
                  </p>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-[36px] font-black tracking-tighter text-procarni-dark tabular-nums">
                      {purchaseStats.lastCurrency === 'VES'
                        ? 'Bs. '
                        : purchaseStats.lastCurrency === 'EUR'
                        ? '€'
                        : '$'}
                      {fmt(purchaseStats.lastCost, 4)}
                    </span>
                    <span className="text-gray-500 font-bold text-sm">
                      {purchaseStats.lastCurrency}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    Por unidad registrada: {material.unit || 'KG'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Veces Comprado */}
            <Card
              onClick={() => {
                if (purchaseStats.purchase_order_id) {
                  navigate(`/purchase-orders/${purchaseStats.purchase_order_id}`);
                }
              }}
              className={cn(
                'border-none bg-white/70 backdrop-blur-xl ring-1 ring-white/60 shadow-2xl shadow-gray-200/50 rounded-[2rem] p-1.5 transition-all duration-300',
                purchaseStats.purchase_order_id &&
                  'hover:scale-[1.01] cursor-pointer hover:bg-slate-50/50'
              )}
            >
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 rounded-2xl bg-amber-50 text-procarni-alert">
                    <TrendingUp className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                    Compras este Mes
                  </p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-[36px] font-black tracking-tighter text-procarni-dark tabular-nums">
                      {String(purchaseStats.timesPurchasedThisMonth).padStart(2, '0')}
                    </span>
                    {purchaseStats.trend !== 'stable' && (
                      <span
                        className={cn(
                          'flex items-center text-[10px] font-bold gap-0.5 px-1.5 py-0.5 rounded-full',
                          purchaseStats.trend === 'up'
                            ? 'bg-red-50 text-procarni-primary'
                            : 'bg-emerald-50 text-emerald-700'
                        )}
                      >
                        <TrendingUp
                          className={cn(
                            'h-3 w-3',
                            purchaseStats.trend === 'down' && 'rotate-180'
                          )}
                          aria-hidden="true"
                        />
                        {purchaseStats.trend === 'up' ? 'Alza' : 'Baja'}
                      </span>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100/80 text-[10px] space-y-1 text-gray-500 mt-3">
                    {purchaseStats.lastPurchaseDate ? (
                      <>
                        <p className="truncate">
                          Proveedor:{' '}
                          <span className="font-semibold text-slate-800">
                            {purchaseStats.lastSupplier}
                          </span>
                        </p>
                        <p>
                          Fecha:{' '}
                          <span className="font-semibold text-slate-800">
                            {new Date(purchaseStats.lastPurchaseDate).toLocaleDateString()}
                          </span>
                        </p>
                      </>
                    ) : (
                      <p className="italic text-gray-400">Sin compras registradas</p>
                    )}
                    <p>
                      Demanda Reciente:{' '}
                      <span
                        className={cn(
                          'font-bold',
                          purchaseStats.demand === 'Alta'
                            ? 'text-procarni-primary'
                            : 'text-slate-700'
                        )}
                      >
                        {purchaseStats.demand}
                      </span>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Layout Wrapper */}
        <div className="grid grid-cols-12 gap-8">
          {/* Central Configuration Section & Tables */}
          <div className="col-span-12 lg:col-span-9 space-y-8">
            <MaterialConfigForm
              isNew={isNew}
              material={material}
              materialName={materialName}
              setMaterialName={setMaterialName}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              categories={categories}
              isLoadingCategories={isLoadingCategories}
              selectedUnitId={selectedUnitId}
              setSelectedUnitId={setSelectedUnitId}
              filteredUnits={filteredUnits}
              isActive={isActive}
              setIsActive={setIsActive}
              isExempt={isExempt}
              setIsExempt={setIsExempt}
              isMasterLocal={isMasterLocal}
              setIsMasterLocal={setIsMasterLocal}
              selectedParentId={selectedParentId}
              setSelectedParentId={setSelectedParentId}
              selectedParentName={selectedParentName}
              setSelectedParentName={setSelectedParentName}
              showSearch={showSearch}
              setShowSearch={setShowSearch}
              fetchMasterMaterials={fetchMasterMaterials}
              nameProvided={nameProvided}
              setNameProvided={setNameProvided}
              color={color}
              setColor={setColor}
              brand={brand}
              setBrand={setBrand}
              specialStructure={specialStructure}
              setSpecialStructure={setSpecialStructure}
              tripaTipo={tripaTipo}
              setTripaTipo={setTripaTipo}
              tripaMedida={tripaMedida}
              setTripaMedida={setTripaMedida}
              tripaColor={tripaColor}
              setTripaColor={setTripaColor}
              tripaMetros={tripaMetros}
              setTripaMetros={setTripaMetros}
              tripaVariaciones={tripaVariaciones}
              setTripaVariaciones={setTripaVariaciones}
              btPrefix={btPrefix}
              setBtPrefix={setBtPrefix}
              btTipo={btTipo}
              setBtTipo={setBtTipo}
              btMedidaValor={btMedidaValor}
              setBtMedidaValor={setBtMedidaValor}
              btMedidaUnidad={btMedidaUnidad}
              setBtMedidaUnidad={setBtMedidaUnidad}
              btColor={btColor}
              setBtColor={setBtColor}
              btMicra={btMicra}
              setBtMicra={setBtMicra}
              btUso={btUso}
              setBtUso={setBtUso}
              btVariaciones={btVariaciones}
              setBtVariaciones={setBtVariaciones}
            />

            {!isNew && (
              <MaterialTablesSection
                suppliers={suppliers}
                isLoadingSuppliers={isLoadingSuppliers}
                priceHistory={priceHistory}
                onOpenAddSupplier={handleOpenAddSupplier}
                onNavigateSupplier={(supplierId) => navigate(`/suppliers/${supplierId}`)}
              />
            )}
          </div>

          {/* Sticky Action Sidebar */}
          <MaterialSidebarAndHistory
            isNew={isNew}
            material={material}
            materialName={materialName}
            isHistoryOpen={isHistoryOpen}
            setIsHistoryOpen={setIsHistoryOpen}
            activeHistoryTab={activeHistoryTab}
            setActiveHistoryTab={setActiveHistoryTab}
            filterPeriod={filterPeriod}
            setFilterPeriod={setFilterPeriod}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
            filteredPriceHistory={filteredPriceHistory}
            refetchPriceHistory={refetchPriceHistory}
            isFetchingPriceHistory={isFetchingPriceHistory}
            handleDownloadPriceHistoryPDF={handleDownloadPriceHistoryPDF}
            materialPOs={materialPOs}
            isLoadingPOs={isLoadingPOs}
            isSaving={isSaving}
            handleSaveChanges={handleSaveChanges}
            handleGenerarOrdenCompra={handleGenerarOrdenCompra}
            onNavigatePO={(poId) => navigate(`/purchase-orders/${poId}`)}
          />

          <MaterialSupplierAssociationModal
            open={isAddSupplierOpen}
            onOpenChange={setIsAddSupplierOpen}
            suppliers={suppliers}
            filteredSuppliers={filteredSuppliers}
            selectedSupplierIds={selectedSupplierIds}
            setSelectedSupplierIds={setSelectedSupplierIds}
            supplierSearchQuery={supplierSearchQuery}
            setSupplierSearchQuery={setSupplierSearchQuery}
            isAssociating={isAssociating}
            onSave={handleSaveSupplierAssociations}
          />
        </div>
      </div>
    </div>
  );
};

export default MaterialGeneralProfile;
