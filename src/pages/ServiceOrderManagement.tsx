// src/pages/ServiceOrderManagement.tsx

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { PlusCircle, Search, Eye, Edit, Archive, RotateCcw, Wrench, XCircle, Trash2, CheckCircle, Trash, ChevronDown, ChevronRight, Package, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import PDFDownloadButton from '@/components/PDFDownloadButton';
import { serviceOrderService, ServiceOrderWithRelations } from '@/services/serviceOrderService';
import { showError, showSuccess } from '@/utils/toast';
import { useSession } from '@/components/SessionContextProvider';
import { Input } from '@/components/ui/input';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDebounce } from 'use-debounce';
import PaginationControls from '@/components/PaginationControls';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { calculateTotals } from '@/utils/calculations';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SERVICE_ORDER_STATUS_TRANSLATIONS, getStatusColorClass, translateStatus } from '@/utils/statusTranslations';

const STATUS_TRANSLATIONS = SERVICE_ORDER_STATUS_TRANSLATIONS;

const formatSequenceNumber = (sequence?: number, dateString?: string): string => {
  if (!sequence) return 'N/A';
  const date = dateString ? new Date(dateString) : new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const seq = String(sequence).padStart(3, '0');
  return `OS-${year}-${month}-${seq}`;
};

const ServiceOrderManagement = () => {
  const queryClient = useQueryClient();
  const { session, role, supabase } = useSession();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const isMobileView = isMobile || isTablet;

  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = 25;
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch] = useDebounce(searchInput, 500);
  const activeTab = (searchParams.get('tab') || 'all') as 'active' | 'archived' | 'approved' | 'rejected' | 'all';

  const updateSearchParams = (key: string, value: string | null) => {
    setSearchParams(prev => {
      if (value) prev.set(key, value);
      else prev.delete(key);
      if (key !== 'page') prev.set('page', '1');
      return prev;
    });
  };

  const [showHistory, setShowHistory] = useState(false);

  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [orderToModify, setOrderToModify] = useState<{ id: string; action: 'archive' | 'unarchive' | 'delete' } | null>(null);

  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [orderToReject, setOrderToReject] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkApproveDialogOpen, setIsBulkApproveDialogOpen] = useState(false);
  const [isBulkArchiveDialogOpen, setIsBulkArchiveDialogOpen] = useState(false);
  const [isBulkRejectDialogOpen, setIsBulkRejectDialogOpen] = useState(false);
  const [isBulkRestoreDialogOpen, setIsBulkRestoreDialogOpen] = useState(false);
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = useState(false);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchInput(value);
    updateSearchParams('search', value);
  };

  const translateTabToStatus = (tab: string) => {
    switch (tab) {
      case 'active': return 'Active';
      case 'approved': return 'Approved';
      case 'topay': return 'ToPay';
      case 'archived': return 'Archived';
      case 'rejected': return 'Rejected';
      case 'all': return 'All';
      default: return 'Active';
    }
  };

  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [usersList, setUsersList] = useState<{ id: string; first_name: string | null; last_name: string | null; email: string | null }[]>([]);

  useEffect(() => {
    const fetchUsers = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .order('first_name', { ascending: true });
      if (!error && data) {
        setUsersList(data);
      }
    };
    fetchUsers();
  }, [supabase]);

  // Centralized query for all tabs with pagination
  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ['serviceOrders_paginated', page, pageSize, debouncedSearch, activeTab, selectedUserId],
    queryFn: () => serviceOrderService.getPaginated(page, pageSize, debouncedSearch, translateTabToStatus(activeTab) as Parameters<typeof serviceOrderService.getPaginated>[3], selectedUserId),
    enabled: !!session,
    placeholderData: keepPreviousData,
  });

  const currentOrders = data?.data || [];
  const totalCount = data?.count || 0;

  const archiveMutation = useMutation({
    mutationFn: (id: string) => serviceOrderService.updateStatus(id, 'Archived'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess('Orden de servicio archivada exitosamente.');
      setIsConfirmDialogOpen(false);
      setOrderToModify(null);
    },
    onError: (err) => {
      showError(`Error al archivar orden: ${err.message}`);
      setIsConfirmDialogOpen(false);
      setOrderToModify(null);
    },
  });

  const unarchiveMutation = useMutation({
    mutationFn: (id: string) => serviceOrderService.updateStatus(id, 'Draft'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess('Orden de servicio desarchivada exitosamente.');
      setIsConfirmDialogOpen(false);
      setOrderToModify(null);
    },
    onError: (err) => {
      showError(`Error al desarchivar orden: ${err.message}`);
      setIsConfirmDialogOpen(false);
      setOrderToModify(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: serviceOrderService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess('Orden de servicio eliminada permanentemente.');
      setIsDeleteDialogOpen(false);
      setOrderToModify(null);
    },
    onError: (err) => {
      showError(`Error al eliminar orden: ${err.message}`);
      setIsDeleteDialogOpen(false);
      setOrderToModify(null);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => serviceOrderService.updateStatus(id, 'Rejected'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess('Orden de servicio rechazada exitosamente.');
      setIsRejectDialogOpen(false);
      setOrderToReject(null);
    },
    onError: (err) => {
      showError(`Error al rechazar orden: ${err.message}`);
      setIsRejectDialogOpen(false);
      setOrderToReject(null);
    },
  });

  const handleRejectClick = (id: string) => {
    setOrderToReject(id);
    setIsRejectDialogOpen(true);
  };

  const confirmReject = async () => {
    if (orderToReject) {
      await rejectMutation.mutateAsync(orderToReject);
    }
  };

  const confirmAction = (id: string, action: 'archive' | 'unarchive') => {
    setOrderToModify({ id, action });
    setIsConfirmDialogOpen(true);
  };

  const confirmDelete = (id: string) => {
    setOrderToModify({ id, action: 'delete' });
    setIsDeleteDialogOpen(true);
  };

  const executeAction = async () => {
    if (!orderToModify) return;

    if (orderToModify.action === 'delete') {
      await deleteMutation.mutateAsync(orderToModify.id);
    }
  }

  // Multiple Selection Logic
  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleAll = () => {
    if (selectedIds.size === currentOrders.length && currentOrders.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(currentOrders.map(o => o.id)));
    }
  };

  const executeBulkApprove = async () => {
    try {
      await Promise.all(Array.from(selectedIds).map(id => serviceOrderService.updateStatus(id, 'Approved')));
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess(`${selectedIds.size} órdenes aprobadas exitosamente.`);
      setSelectedIds(new Set());
      setIsBulkApproveDialogOpen(false);
    } catch (error) {
      console.error('Error approving orders:', error);
      showError('Error al aprobar las órdenes seleccionadas.');
    }
  };

  const executeBulkReject = async () => {
    try {
      await Promise.all(Array.from(selectedIds).map(id => serviceOrderService.updateStatus(id, 'Rejected')));
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess(`${selectedIds.size} órdenes rechazadas exitosamente.`);
      setSelectedIds(new Set());
      setIsBulkRejectDialogOpen(false);
    } catch (error) {
      console.error('Error rejecting orders:', error);
      showError('Error al rechazar las órdenes seleccionadas.');
    }
  };

  const executeBulkArchive = async () => {
    try {
      await Promise.all(Array.from(selectedIds).map(id => serviceOrderService.updateStatus(id, 'Archived')));
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess(`${selectedIds.size} órdenes archivadas exitosamente.`);
      setSelectedIds(new Set());
      setIsBulkArchiveDialogOpen(false);
    } catch (error) {
      console.error('Error archiving orders:', error);
      showError('Error al archivar las órdenes seleccionadas.');
    }
  };

  const executeBulkRestore = async () => {
    try {
      await Promise.all(Array.from(selectedIds).map(id => serviceOrderService.updateStatus(id, 'Draft')));
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess(`${selectedIds.size} órdenes restauradas a borrador.`);
      setSelectedIds(new Set());
      setIsBulkRestoreDialogOpen(false);
    } catch (error) {
      console.error('Error restoring orders:', error);
      showError('Error al restaurar las órdenes seleccionadas.');
    }
  };

  const executeBulkDelete = async () => {
    try {
      await Promise.all(Array.from(selectedIds).map(id => serviceOrderService.delete(id)));
      queryClient.invalidateQueries({ queryKey: ['serviceOrders_paginated'] });
      showSuccess(`${selectedIds.size} órdenes eliminadas permanentemente.`);
      setSelectedIds(new Set());
      setIsBulkDeleteDialogOpen(false);
    } catch (error) {
      console.error('Error deleting orders:', error);
      showError('Error al eliminar las órdenes seleccionadas.');
    }
  };

  const handleViewDetails = (orderId: string) => {
    navigate(`/service-orders/${orderId}`);
  };

  const handleEditOrder = (orderId: string) => {
    navigate(`/service-orders/edit/${orderId}`);
  };

  const getStatusBadgeClass = getStatusColorClass;

  if (error) {
    showError(error.message);
    return (
      <div className="container mx-auto p-4 text-center text-destructive">
        Error al cargar las órdenes de servicio: {error.message}
      </div>
    );
  }

  const renderMobileCard = (order: ServiceOrderWithRelations) => {
    const isExpanded = expandedRowId === order.id;
    const serviceItems = order.service_order_items || [];
    const materialItems = order.service_order_materials || [];
    const totalItemsCount = serviceItems.length + materialItems.length;

    const combinedItems = [
      ...serviceItems.map((i) => ({ ...i, name: i.description, isService: true })),
      ...materialItems.map((m) => ({ ...m, name: m.material_name || m.materials?.name || 'Material', isService: false }))
    ];
    const totals = calculateTotals(combinedItems as unknown as Parameters<typeof calculateTotals>[0]);

    return (
      <Card
        key={order.id}
        onClick={() => navigate(`/service-orders/${order.id}`)}
        className={cn(
          "bg-white/80 backdrop-blur-xl border border-slate-100 shadow-xl shadow-gray-200/50 ring-1 ring-white rounded-3xl p-5 transition-all overflow-hidden cursor-pointer hover:border-slate-200",
          selectedIds.has(order.id) && "ring-2 ring-procarni-secondary border-procarni-secondary",
          isExpanded && "border-l-4 border-l-procarni-primary"
        )}
      >
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Checkbox
              checked={selectedIds.has(order.id)}
              onCheckedChange={() => toggleSelection(order.id)}
              onClick={(e) => e.stopPropagation()}
            />
            <CardTitle className="text-base truncate font-mono font-bold text-procarni-dark">
              {formatSequenceNumber(order.sequence_number, order.created_at)}
            </CardTitle>
          </div>
          <span className={cn("px-2 py-0.5 text-[11px] font-semibold rounded-md border shrink-0", getStatusBadgeClass(order.status))}>
            {STATUS_TRANSLATIONS[order.status] || order.status}
          </span>
        </div>

        <div className="space-y-1.5 text-xs mb-3">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Proveedor</span>
            <p className="font-semibold text-slate-900 truncate">{order.suppliers?.name || 'N/A'}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400">Equipo / Servicio</span>
              <p className="font-medium text-slate-700 truncate">{order.equipment_name || 'General'}</p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400">Monto Total</span>
              <p className="font-mono font-bold text-procarni-dark text-sm">
                {totals.total.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {order.currency}
              </p>
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Fecha Servicio</span>
            <p className="text-slate-600">{order.service_date ? format(new Date(order.service_date), 'dd/MM/yyyy') : 'N/A'}</p>
          </div>
        </div>

        {/* Expand Accordion Button for Mobile Items */}
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            setExpandedRowId(isExpanded ? null : order.id);
          }}
          className="w-full flex items-center justify-between text-xs py-2 bg-slate-50/80 hover:bg-slate-100/80 border-slate-200 text-slate-700 font-medium rounded-xl my-2"
        >
          <span className="flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5 text-procarni-secondary" />
            {totalItemsCount} {totalItemsCount === 1 ? 'ítem e insumo' : 'ítems e insumos'}
          </span>
          <span className="flex items-center gap-1 text-slate-500 font-semibold text-[11px]">
            {isExpanded ? 'Ocultar' : 'Ver detalle'}
            {isExpanded ? <ChevronDown className="h-4 w-4 text-procarni-primary" /> : <ChevronRight className="h-4 w-4" />}
          </span>
        </Button>

        {/* Expanded Items Cards on Mobile */}
        {isExpanded && (
          <div 
            className="mt-3 space-y-2 border-t border-slate-100 pt-3 animate-in fade-in slide-in-from-top-1 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {totalItemsCount === 0 ? (
              <p className="text-xs text-slate-400 italic py-1 text-center">No hay ítems ni insumos registrados.</p>
            ) : (
              <div className="space-y-2">
                {combinedItems.map((item, idx: number) => {
                  const qty = Number(item.quantity || 1);
                  const unitPrice = Number(item.unit_price || 0);
                  const lineTotal = Number(item.total_price || qty * unitPrice);

                  return (
                    <div key={item.id || idx} className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100 text-xs space-y-1">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <span className="font-semibold text-slate-800 block">{idx + 1}. {item.name || (item.isService ? 'Servicio Técnico' : 'Material')}</span>
                          {item.description && (
                            <p className="text-[11px] text-slate-500 italic mt-0.5"><span className="font-medium text-slate-400 not-italic">Nota:</span> {item.description}</p>
                          )}
                        </div>
                        <span className="font-mono font-bold text-procarni-dark shrink-0">
                          {lineTotal.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {order.currency}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500 font-mono pt-0.5 border-t border-slate-200/40">
                        <span>Cant: {qty} {item.unit || 'UND'} × {unitPrice.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  );
                })}

                {/* Sub-table Totals Summary Footer */}
                <div className="bg-slate-100/80 p-2.5 rounded-xl text-xs font-mono space-y-1 border border-slate-200/60 mt-2">
                  <div className="flex justify-between text-slate-800 font-bold">
                    <span className="text-procarni-dark font-extrabold">TOTAL SERVICIO:</span>
                    <span className="text-procarni-primary font-black text-sm">{totals.total.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {order.currency}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons Footer */}
        <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
          <span className="text-[11px] text-slate-400 font-medium">Opciones</span>
          <div className="flex items-center gap-1">
            <PDFDownloadButton
              orderId={order.id}
              endpoint="generate-so-pdf"
              fileNameGenerator={() => {
                const sequence = formatSequenceNumber(order.sequence_number, order.created_at);
                const supplierName = order.suppliers?.name?.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_') || 'Proveedor';
                return `${sequence}-${supplierName}.pdf`;
              }}
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs text-blue-600 border-blue-100 hover:bg-blue-50"
              label="PDF"
            />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-slate-100 text-slate-500">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-2xl shadow-xl border border-slate-100 p-1.5">
                <DropdownMenuItem
                  onClick={() => handleViewDetails(order.id)}
                  className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:text-procarni-blue hover:bg-slate-50"
                >
                  <Eye className="h-4 w-4 text-slate-400" />
                  <span>Ver Detalles</span>
                </DropdownMenuItem>

                {order.status !== 'Archived' ? (
                  <DropdownMenuItem
                    onClick={() => confirmAction(order.id, 'archive')}
                    className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:bg-slate-50"
                  >
                    <Archive className="h-4 w-4 text-slate-400" />
                    <span>Archivar</span>
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem
                      onClick={() => confirmAction(order.id, 'unarchive')}
                      className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-4 w-4 text-slate-400" />
                      <span>Desarchivar</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => confirmDelete(order.id)}
                      className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-destructive hover:bg-red-50 focus:text-destructive focus:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Eliminar</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="container mx-auto p-4 md:p-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/70 backdrop-blur-xl border border-slate-100 shadow-xl shadow-slate-200/40 ring-1 ring-white rounded-3xl p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-procarni-primary/10 text-procarni-primary">
              <Wrench className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-procarni-dark tracking-tight">Órdenes de Servicio</h1>
          </div>
          <p className="text-xs md:text-sm text-slate-500 font-medium">
            Control y seguimiento de órdenes de servicio, mantenimientos técnicos y proveedores.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <Button
            variant={showHistory ? "secondary" : "outline"}
            onClick={() => {
              const newMode = !showHistory;
              setShowHistory(newMode);
              updateSearchParams('tab', newMode ? 'archived' : 'all');
            }}
            className="border-slate-200 bg-slate-50/80 hover:bg-slate-100 text-slate-700 shadow-sm rounded-2xl h-10 px-4 font-semibold text-xs transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center gap-2"
            size="sm"
          >
            {showHistory ? <CheckCircle className="h-4 w-4 text-emerald-600" /> : <Archive className="h-4 w-4 text-slate-500" />}
            <span>{showHistory ? 'Ver Activos' : 'Historial'}</span>
          </Button>
          <Button
            asChild
            className="bg-procarni-secondary hover:bg-emerald-800 text-white shadow-lg shadow-emerald-900/10 rounded-2xl h-10 px-4 font-semibold text-xs transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center gap-2 w-full sm:w-auto"
            size="sm"
          >
            <Link to="/generate-so">
              <PlusCircle className="h-4 w-4" />
              <span>Nueva Orden</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Main Content Card */}
      <Card className="bg-white/80 backdrop-blur-xl border border-slate-100 shadow-xl shadow-gray-200/50 ring-1 ring-white rounded-3xl p-6 overflow-hidden">
        <CardContent className="p-0 space-y-5">
          <Tabs value={activeTab} onValueChange={(value) => updateSearchParams('tab', value)} className="w-full space-y-5">
            <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
              <TabsList className={cn("bg-slate-100/80 p-1 rounded-2xl border border-slate-200/60 inline-flex items-center flex-wrap gap-1 min-h-[44px]", !showHistory ? "grid grid-cols-2 sm:flex" : "grid grid-cols-2")}>
                {!showHistory ? (
                  <>
                    <TabsTrigger value="all" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all inline-flex items-center justify-center text-center">Todas</TabsTrigger>
                    <TabsTrigger value="active" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all inline-flex items-center justify-center text-center">Borradores</TabsTrigger>
                    <TabsTrigger value="approved" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all inline-flex items-center justify-center text-center">Aprobadas</TabsTrigger>
                    <TabsTrigger value="topay" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all inline-flex items-center justify-center text-center">Por pagar</TabsTrigger>
                  </>
                ) : (
                  <>
                    <TabsTrigger value="archived" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all inline-flex items-center justify-center text-center">Archivadas</TabsTrigger>
                    <TabsTrigger value="rejected" className="rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-procarni-blue data-[state=active]:shadow-sm transition-all inline-flex items-center justify-center text-center">Rechazadas</TabsTrigger>
                  </>
                )}
              </TabsList>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                {/* Filtro Por Usuario */}
                <div className="w-full sm:w-52">
                  <Select
                    value={selectedUserId}
                    onValueChange={setSelectedUserId}
                  >
                    <SelectTrigger className="w-full h-10 bg-slate-50/80 border-slate-200/80 rounded-2xl text-xs font-medium focus:ring-procarni-primary/20">
                      <SelectValue placeholder="POR USUARIO" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl shadow-xl border border-slate-100">
                      <SelectItem value="all">TODOS LOS USUARIOS</SelectItem>
                      {usersList.map((u) => {
                        const name = u.first_name || u.last_name 
                          ? `${u.first_name || ''} ${u.last_name || ''}`.trim() 
                          : u.email || 'Usuario';
                        return (
                          <SelectItem key={u.id} value={u.id}>
                            {name.toUpperCase()}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="Buscar orden..."
                    className="w-full bg-slate-50/80 border-slate-200/80 rounded-2xl pl-10 h-10 text-xs focus:bg-white focus:ring-2 focus:ring-procarni-primary/20 transition-all shadow-none"
                    value={searchInput}
                    onChange={handleSearchChange}
                  />
                </div>
              </div>
            </div>

            <TabsContent value={activeTab} className="mt-0">
              {/* Bulk Actions Bar */}
              {selectedIds.size > 0 && (
                <div className="bg-procarni-primary/5 border border-procarni-primary/20 p-2.5 rounded-2xl mb-4 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                  <span className="text-xs font-bold text-procarni-primary ml-2">{selectedIds.size} {isMobile ? 'Sel.' : 'seleccionados'}</span>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="h-8 rounded-xl text-xs hover:bg-white/50">
                      Cancelar
                    </Button>
                    <TooltipProvider delayDuration={0}>
                      <div className="flex gap-1.5">
                        {!showHistory ? (
                          <>
                            {(() => {
                              const selectedOrders = currentOrders.filter(order => selectedIds.has(order.id));
                              const canBulkApprove = selectedOrders.length > 0 && selectedOrders.every(order => order.status === 'Draft');
                              const canBulkReject = selectedOrders.length > 0 && selectedOrders.every(order => order.status === 'Draft');

                              return (
                                <>
                                  {(activeTab === 'active' || role === 'admin') && (
                                    <>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button
                                            variant="outline"
                                            size="icon"
                                            disabled={!canBulkApprove}
                                            className="h-8 w-8 rounded-xl text-procarni-secondary border-procarni-secondary/20 hover:bg-procarni-secondary hover:text-white disabled:opacity-40"
                                            onClick={() => setIsBulkApproveDialogOpen(true)}
                                          >
                                            <CheckCircle className="h-4 w-4" />
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Aprobar Seleccionadas</TooltipContent>
                                      </Tooltip>

                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button
                                            variant="outline"
                                            size="icon"
                                            disabled={!canBulkReject}
                                            className="h-8 w-8 rounded-xl text-red-500 border-red-200 hover:bg-red-500 hover:text-white disabled:opacity-40"
                                            onClick={() => setIsBulkRejectDialogOpen(true)}
                                          >
                                            <XCircle className="h-4 w-4" />
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Rechazar Seleccionadas</TooltipContent>
                                      </Tooltip>
                                    </>
                                  )}
                                </>
                              );
                            })()}

                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 rounded-xl text-slate-500 border-slate-200 hover:bg-slate-500 hover:text-white"
                                  onClick={() => setIsBulkArchiveDialogOpen(true)}
                                >
                                  <Archive className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Archivar Seleccionadas</TooltipContent>
                            </Tooltip>
                          </>
                        ) : (
                          <>
                            {(activeTab === 'archived' || role === 'admin') && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 rounded-xl text-procarni-secondary border-procarni-secondary/20 hover:bg-procarni-secondary hover:text-white"
                                    onClick={() => setIsBulkRestoreDialogOpen(true)}
                                  >
                                    <RotateCcw className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Restaurar Seleccionadas</TooltipContent>
                              </Tooltip>
                            )}

                            {role === 'admin' && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 text-destructive border-destructive/20 hover:bg-destructive hover:text-white"
                                    onClick={() => setIsBulkDeleteDialogOpen(true)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Eliminar Permanentemente</TooltipContent>
                              </Tooltip>
                            )}
                          </>
                        )}
                      </div>
                    </TooltipProvider>
                  </div>
                </div>
              )}
              <div className={cn("transition-opacity duration-200 mt-4", isFetching && "opacity-50 pointer-events-none")}>
              {currentOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <div className="bg-slate-100 text-slate-400 p-4 rounded-full mb-4 ring-8 ring-slate-50/50">
                    <Search className="h-8 w-8" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">No se encontraron órdenes</h3>
                  <p className="text-xs text-slate-500 max-w-sm mt-1">
                    No hay órdenes registradas para esta vista o no coinciden con los filtros aplicados.
                  </p>
                </div>
              ) : (
                isMobileView ? (
                  <div className="grid gap-3">
                    {currentOrders.map(renderMobileCard)}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-100 overflow-hidden bg-white shadow-sm">
                    <Table>
                      <TableHeader className="bg-slate-50/80 border-b border-slate-100">
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="w-[30px] pl-3 py-3.5"></TableHead>
                          <TableHead className="w-[40px] pl-2 py-3.5">
                            <Checkbox
                              checked={currentOrders.length > 0 && selectedIds.size === currentOrders.length}
                              onCheckedChange={toggleAll}
                            />
                          </TableHead>
                          <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">N° Orden</TableHead>
                          <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Proveedor</TableHead>
                          <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Equipo</TableHead>
                          <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Tipo Servicio</TableHead>
                          <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Fecha Servicio</TableHead>
                          <TableHead className="font-bold text-[10px] tracking-wider uppercase text-slate-500 py-3.5">Estado</TableHead>
                          <TableHead className="text-right font-bold text-[10px] tracking-wider uppercase text-slate-500 pr-4 py-3.5">Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentOrders.map((order) => {
                          const isExpanded = expandedRowId === order.id;
                          const serviceItems = order.service_order_items || [];
                          const materialItems = order.service_order_materials || [];
                          const totalItemsCount = serviceItems.length + materialItems.length;

                          const serviceTotal = serviceItems.reduce((sum, item) => sum + Number((item.quantity || 1) * (item.unit_price || 0)), 0);
                          const materialTotal = materialItems.reduce((sum, item) => sum + Number((item.quantity || 1) * (item.unit_price || 0)), 0);
                          const grandTotal = serviceTotal + materialTotal;

                          return (
                            <React.Fragment key={order.id}>
                              <TableRow
                                onClick={() => navigate(`/service-orders/${order.id}`)}
                                className={cn(
                                  "cursor-pointer transition-colors border-b border-slate-100/80",
                                  isExpanded
                                    ? "bg-red-50/20 hover:bg-red-50/30 border-l-4 border-l-procarni-primary"
                                    : "hover:bg-slate-50/80"
                                )}
                              >
                                <TableCell 
                                  className="pl-3 py-3 text-slate-400"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedRowId(isExpanded ? null : order.id);
                                  }}
                                >
                                  <button
                                    type="button"
                                    className="p-1 hover:bg-slate-200/70 rounded-lg transition-colors focus:outline-none"
                                    title={isExpanded ? "Ocultar detalle" : "Ver detalle"}
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="h-4 w-4 text-procarni-primary transition-transform duration-200" />
                                    ) : (
                                      <ChevronRight className="h-4 w-4 text-slate-400 hover:text-slate-600 transition-transform duration-200" />
                                    )}
                                  </button>
                                </TableCell>
                                <TableCell className="pl-2 py-3" onClick={(e) => e.stopPropagation()}>
                                  <Checkbox
                                    checked={selectedIds.has(order.id)}
                                    onCheckedChange={() => toggleSelection(order.id)}
                                  />
                                </TableCell>
                                <TableCell className="py-3 font-mono text-xs font-bold text-procarni-dark">
                                  {formatSequenceNumber(order.sequence_number, order.created_at)}
                                </TableCell>
                                <TableCell className="py-3 font-semibold text-slate-900">{order.suppliers?.name || '---'}</TableCell>
                                <TableCell className="py-3 font-semibold text-slate-800 uppercase text-xs">{order.equipment_name || 'N/A'}</TableCell>
                                <TableCell className="py-3 text-slate-600 text-xs">{order.service_type || 'N/A'}</TableCell>
                                <TableCell className="py-3 text-slate-500 text-xs font-medium">{format(new Date(order.service_date), 'dd/MM/yyyy')}</TableCell>
                                <TableCell className="py-3">
                                  <span className={cn("px-2.5 py-0.5 text-xs font-semibold rounded-md border whitespace-nowrap", getStatusBadgeClass(order.status))}>
                                    {STATUS_TRANSLATIONS[order.status] || order.status}
                                  </span>
                                </TableCell>
                                <TableCell className="text-right whitespace-nowrap pr-4 py-3" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex items-center justify-end gap-1">
                                      <PDFDownloadButton
                                        orderId={order.id}
                                        endpoint="generate-so-pdf"
                                        fileNameGenerator={() => {
                                          const sequence = formatSequenceNumber(order.sequence_number, order.created_at);
                                          const supplierName = order.suppliers?.name?.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_') || 'Proveedor';
                                          return `${sequence}-${supplierName}.pdf`;
                                        }}
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-blue-600 hover:bg-blue-50"
                                        label=""
                                      />

                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 rounded-xl hover:bg-slate-100 text-slate-500"
                                            title="Opciones"
                                          >
                                            <MoreHorizontal className="h-4 w-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48 rounded-2xl shadow-xl border border-slate-100 p-1.5">
                                          <DropdownMenuItem
                                            onClick={() => handleViewDetails(order.id)}
                                            className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:text-procarni-blue hover:bg-slate-50"
                                          >
                                            <Eye className="h-4 w-4 text-slate-400" />
                                            <span>Ver Detalles</span>
                                          </DropdownMenuItem>

                                          {order.status !== 'Archived' ? (
                                            <DropdownMenuItem
                                              onClick={() => confirmAction(order.id, 'archive')}
                                              className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:bg-slate-50"
                                            >
                                              <Archive className="h-4 w-4 text-slate-400" />
                                              <span>Archivar</span>
                                            </DropdownMenuItem>
                                          ) : (
                                            <>
                                              <DropdownMenuItem
                                                onClick={() => confirmAction(order.id, 'unarchive')}
                                                className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-slate-700 hover:bg-slate-50"
                                              >
                                                <RotateCcw className="h-4 w-4 text-slate-400" />
                                                <span>Desarchivar</span>
                                              </DropdownMenuItem>
                                              <DropdownMenuItem
                                                onClick={() => confirmDelete(order.id)}
                                                className="flex items-center gap-2 text-xs font-semibold py-2 rounded-xl cursor-pointer text-destructive hover:bg-red-50 focus:text-destructive focus:bg-red-50"
                                              >
                                                <Trash2 className="h-4 w-4" />
                                                <span>Eliminar</span>
                                              </DropdownMenuItem>
                                            </>
                                          )}
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </div>
                                  </TableCell>
                              </TableRow>

                              {isExpanded && (
                                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-b border-slate-200/80">
                                  <TableCell colSpan={9} className="p-4 pl-12" onClick={(e) => e.stopPropagation()}>
                                    <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm space-y-4 animate-in fade-in slide-in-from-top-1 duration-200">
                                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                        <div className="flex items-center gap-2">
                                          <Wrench className="h-4 w-4 text-procarni-secondary" />
                                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Ítems e Insumos del Servicio</h4>
                                          <Badge variant="secondary" className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-full">
                                            {totalItemsCount} {totalItemsCount === 1 ? 'ítem' : 'ítems'}
                                          </Badge>
                                        </div>
                                        <span className="text-[11px] text-slate-400 font-mono">ID: {order.id}</span>
                                      </div>

                                      {totalItemsCount === 0 ? (
                                        <p className="text-xs text-slate-400 italic py-2">No hay ítems ni materiales registrados en esta orden de servicio.</p>
                                      ) : (
                                        <div className="space-y-3">
                                          {serviceItems.length > 0 && (
                                            <div className="overflow-x-auto rounded-lg border border-slate-100">
                                              <Table className="text-xs">
                                                <TableHeader className="bg-slate-50">
                                                  <TableRow className="border-b border-slate-100 hover:bg-transparent">
                                                    <TableHead className="w-[40px] font-bold text-slate-500 py-2 text-center">#</TableHead>
                                                    <TableHead className="font-bold text-slate-500 py-2">Descripción del Servicio</TableHead>
                                                    <TableHead className="text-right font-bold text-slate-500 py-2">Cant.</TableHead>
                                                    <TableHead className="text-right font-bold text-slate-500 py-2">Precio Unit.</TableHead>
                                                    <TableHead className="text-right font-bold text-slate-500 py-2">Total</TableHead>
                                                  </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                  {serviceItems.map((item, idx: number) => {
                                                    const unitPrice = Number(item.unit_price || 0);
                                                    const qty = Number(item.quantity || 1);
                                                    const total = Number(item.total_price || qty * unitPrice);

                                                    return (
                                                      <TableRow key={item.id || idx} className="hover:bg-slate-50/50 border-b border-slate-100/60 last:border-b-0">
                                                        <TableCell className="text-center font-mono text-slate-400 py-2">{idx + 1}</TableCell>
                                                        <TableCell className="font-semibold text-slate-800 py-2">{item.description || 'Servicio Técnico'}</TableCell>
                                                        <TableCell className="text-right font-mono font-bold text-slate-800 py-2">{qty}</TableCell>
                                                        <TableCell className="text-right font-mono text-slate-600 py-2">{unitPrice.toLocaleString('es-VE', { minimumFractionDigits: 2 })} {order.currency}</TableCell>
                                                        <TableCell className="text-right font-mono font-bold text-procarni-dark py-2">{total.toLocaleString('es-VE', { minimumFractionDigits: 2 })} {order.currency}</TableCell>
                                                      </TableRow>
                                                    );
                                                  })}
                                                </TableBody>
                                              </Table>
                                            </div>
                                          )}

                                          {materialItems.length > 0 && (
                                            <div className="space-y-1">
                                              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Materiales y Repuestos Utilizados</p>
                                              <div className="overflow-x-auto rounded-lg border border-slate-100">
                                                <Table className="text-xs">
                                                  <TableHeader className="bg-slate-50">
                                                    <TableRow className="border-b border-slate-100 hover:bg-transparent">
                                                      <TableHead className="w-[40px] font-bold text-slate-500 py-2 text-center">#</TableHead>
                                                      <TableHead className="font-bold text-slate-500 py-2">Material / Repuesto</TableHead>
                                                      <TableHead className="font-bold text-slate-500 py-2">Nota / Observación</TableHead>
                                                      <TableHead className="text-right font-bold text-slate-500 py-2">Cant.</TableHead>
                                                      <TableHead className="text-right font-bold text-slate-500 py-2">Precio Unit.</TableHead>
                                                      <TableHead className="text-right font-bold text-slate-500 py-2">Total</TableHead>
                                                    </TableRow>
                                                  </TableHeader>
                                                  <TableBody>
                                                    {materialItems.map((mat, idx: number) => {
                                                      const unitPrice = Number(mat.unit_price || 0);
                                                      const qty = Number(mat.quantity || 1);
                                                      const total = Number(mat.total_price || qty * unitPrice);
                                                      const matName = mat.material_name || mat.materials?.name || 'Material';

                                                      return (
                                                        <TableRow key={mat.id || idx} className="hover:bg-slate-50/50 border-b border-slate-100/60 last:border-b-0">
                                                          <TableCell className="text-center font-mono text-slate-400 py-2">{idx + 1}</TableCell>
                                                          <TableCell className="font-semibold text-slate-800 py-2">
                                                            {matName}
                                                          </TableCell>
                                                          <TableCell className="py-2 text-xs">
                                                            {mat.description ? (
                                                              <span className="text-slate-600 italic">{mat.description}</span>
                                                            ) : (
                                                              <span className="text-slate-300 italic text-[11px]">Sin notas</span>
                                                            )}
                                                          </TableCell>
                                                          <TableCell className="text-right font-mono font-bold text-slate-800 py-2">
                                                            {qty} <span className="text-[10px] text-slate-400 font-medium ml-0.5">{mat.unit || 'UND'}</span>
                                                          </TableCell>
                                                          <TableCell className="text-right font-mono text-slate-600 py-2">{unitPrice.toLocaleString('es-VE', { minimumFractionDigits: 2 })} {order.currency}</TableCell>
                                                          <TableCell className="text-right font-mono font-bold text-procarni-dark py-2">{total.toLocaleString('es-VE', { minimumFractionDigits: 2 })} {order.currency}</TableCell>
                                                        </TableRow>
                                                      );
                                                    })}
                                                  </TableBody>
                                                </Table>
                                              </div>
                                            </div>
                                          )}

                                          {/* General Details & Observations if any */}
                                          {(order.detailed_service_description || order.observations) && (
                                            <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 text-xs space-y-1">
                                              {order.detailed_service_description && (
                                                <p className="text-slate-700">
                                                  <span className="font-bold text-slate-500 uppercase text-[10px] block">Detalle del Servicio:</span>
                                                  {order.detailed_service_description}
                                                </p>
                                              )}
                                              {order.observations && (
                                                <p className="text-slate-700 mt-1">
                                                  <span className="font-bold text-slate-500 uppercase text-[10px] block">Observaciones Generales:</span>
                                                  {order.observations}
                                                </p>
                                              )}
                                            </div>
                                          )}

                                          {/* Total summary footer */}
                                          <div className="bg-slate-50/80 px-4 py-2 border-t border-slate-100 flex justify-end gap-6 text-xs font-mono rounded-lg">
                                            <div><span className="text-slate-500 font-bold">TOTAL SERVICIO:</span> <span className="font-bold text-procarni-primary">{grandTotal.toLocaleString('es-VE', { minimumFractionDigits: 2 })} {order.currency}</span></div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )
              )}
              </div>

              <div className="mt-6 flex justify-center w-full">
                <PaginationControls
                  currentPage={page}
                  totalCount={totalCount}
                  pageSize={pageSize}
                  onPageChange={(newPage) => updateSearchParams('page', newPage.toString())}
                />
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      {/* Reject Confirmation Dialog */}
      <AlertDialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Rechazo</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas rechazar esta orden de servicio?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rejectMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmReject}
              disabled={rejectMutation.isPending}
              className="bg-procarni-primary hover:bg-procarni-primary/90 text-white"
            >
              Rechazar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog for archive/unarchive confirmation */}
      <AlertDialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {orderToModify?.action === 'archive' ? 'Confirmar Archivado' : 'Confirmar Desarchivado'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {orderToModify?.action === 'archive'
                ? '¿Estás seguro de que deseas archivar esta orden de servicio? Podrás restaurarla más tarde.'
                : '¿Estás seguro de que deseas restaurar esta orden de servicio a la lista activa?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={archiveMutation.isPending || unarchiveMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeAction}
              disabled={archiveMutation.isPending || unarchiveMutation.isPending}
              className={orderToModify?.action === 'archive' ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : "bg-procarni-secondary hover:bg-green-700"}
            >
              {orderToModify?.action === 'archive' ? 'Archivar' : 'Desarchivar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog for permanent delete confirmation (OS only) */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Eliminación Permanente</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción es irreversible. ¿Estás seguro de que deseas eliminar permanentemente esta Orden de Servicio?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeAction}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar Permanentemente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Approve Confirmation Dialog */}
      <AlertDialog open={isBulkApproveDialogOpen} onOpenChange={setIsBulkApproveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Aprobación Masiva</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas aprobar las {selectedIds.size} órdenes de servicio seleccionadas?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={executeBulkApprove} className="bg-procarni-secondary hover:bg-green-700 text-white">
              Aprobar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Archive Confirmation Dialog */}
      <AlertDialog open={isBulkArchiveDialogOpen} onOpenChange={setIsBulkArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Archivado Masivo</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas archivar las {selectedIds.size} órdenes de servicio seleccionadas?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={executeBulkArchive} className="bg-gray-800 text-white hover:bg-gray-900">
              Archivar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Reject Confirmation Dialog */}
      <AlertDialog open={isBulkRejectDialogOpen} onOpenChange={setIsBulkRejectDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Rechazo Masivo</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas rechazar las {selectedIds.size} órdenes de servicio seleccionadas?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={executeBulkReject} className="bg-red-600 hover:bg-red-700 text-white">
              Rechazar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Restore Confirmation Dialog */}
      <AlertDialog open={isBulkRestoreDialogOpen} onOpenChange={setIsBulkRestoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Restauración Masiva</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas restaurar las {selectedIds.size} órdenes de servicio seleccionadas a Borrador?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={executeBulkRestore} className="bg-procarni-secondary hover:bg-green-700 text-white">
              Restaurar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog open={isBulkDeleteDialogOpen} onOpenChange={setIsBulkDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Eliminación Masiva Permanente</AlertDialogTitle>
            <AlertDialogDescription className="text-red-500 font-medium">
              Esta acción es irreversible y afectará a {selectedIds.size} órdenes.
            </AlertDialogDescription>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar permanentemente todas las órdenes seleccionadas?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={executeBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Eliminar Permanentemente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
};

export default ServiceOrderManagement;