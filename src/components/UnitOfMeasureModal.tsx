"use client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlusCircle, Trash2, Loader2, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { getAllUnits, createUnit, deleteUnit, toggleUnitActive } from '@/integrations/supabase/data';
import { showError, showSuccess } from '@/utils/toast';
import { useSession } from '@/components/SessionContextProvider';

interface UnitOfMeasureModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const UnitOfMeasureModal: React.FC<UnitOfMeasureModalProps> = ({ open, onOpenChange }) => {
    const queryClient = useQueryClient();
    const { session } = useSession();
    const userId = session?.user?.id;
    const [newUnitName, setNewUnitName] = useState('');
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [unitToDeleteId, setUnitToDeleteId] = useState<string | null>(null);

    const { data: units = [], isLoading } = useQuery({
        queryKey: ['units_of_measure', 'all'],
        queryFn: () => getAllUnits(true),
    });

    const createMutation = useMutation({
        mutationFn: (name: string) => createUnit(name, userId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['units_of_measure'] });
            setNewUnitName('');
            showSuccess('Unidad de medida creada.');
        },
    });

    const toggleMutation = useMutation({
        mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => toggleUnitActive(id, isActive),
        onSuccess: (success, variables) => {
            if (success) {
                queryClient.invalidateQueries({ queryKey: ['units_of_measure'] });
                showSuccess(variables.isActive ? 'Unidad de medida habilitada.' : 'Unidad de medida deshabilitada.');
            }
        },
    });

    const deleteMutation = useMutation({
        mutationFn: deleteUnit,
        onSuccess: (success) => {
            if (success) {
                queryClient.invalidateQueries({ queryKey: ['units_of_measure'] });
                showSuccess('Unidad de medida eliminada.');
                setIsDeleteDialogOpen(false);
                setUnitToDeleteId(null);
            }
        },
    });

    const handleAddUnit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newUnitName.trim()) return;
        await createMutation.mutateAsync(newUnitName);
    };

    const confirmDeleteUnit = (id: string) => {
        setUnitToDeleteId(id);
        setIsDeleteDialogOpen(true);
    };

    const executeDeleteUnit = async () => {
        if (unitToDeleteId) {
            await deleteMutation.mutateAsync(unitToDeleteId);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Ruler className="h-5 w-5 text-procarni-primary" aria-hidden="true" />
                        Gestionar Unidades de Medida
                    </DialogTitle>
                    <DialogDescription>
                        Añade, habilita, deshabilita o elimina las unidades de medida utilizadas en el sistema.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleAddUnit} className="flex gap-2 my-4">
                    <Input
                        placeholder="Ej: TON, MTS, DOC"
                        value={newUnitName}
                        onChange={(e) => setNewUnitName(e.target.value)}
                        className="uppercase"
                        disabled={createMutation.isPending}
                    />
                    <Button
                        type="submit"
                        disabled={!newUnitName.trim() || createMutation.isPending}
                        className="bg-procarni-secondary hover:bg-green-700 shrink-0"
                    >
                        {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4 mr-2" />}
                        Añadir
                    </Button>
                </form>

                <div className="max-h-[300px] overflow-y-auto rounded-md border">
                    <Table>
                        <TableHeader className="bg-muted/50 sticky top-0 z-10">
                            <TableRow>
                                <TableHead>Nombre</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="h-24 text-center">
                                        Cargando unidades...
                                    </TableCell>
                                </TableRow>
                            ) : units.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                                        No hay unidades registradas.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                units.map((unit) => {
                                    const isActive = unit.is_active !== false;
                                    return (
                                        <TableRow key={unit.id} className={!isActive ? 'opacity-60 bg-muted/20' : undefined}>
                                            <TableCell className="font-medium">{unit.name}</TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={isActive ? 'secondary' : 'outline'}
                                                    className={isActive
                                                        ? 'bg-emerald-50 text-procarni-secondary border-emerald-200'
                                                        : 'bg-gray-100 text-gray-500 border-gray-200'}
                                                >
                                                    {isActive ? 'Activa' : 'Deshabilitada'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="inline-flex items-center justify-end gap-2">
                                                    <Switch
                                                        checked={isActive}
                                                        disabled={toggleMutation.isPending}
                                                        aria-label={`${isActive ? 'Deshabilitar' : 'Habilitar'} unidad ${unit.name}`}
                                                        onCheckedChange={(checked) =>
                                                            toggleMutation.mutate({ id: unit.id, isActive: checked })
                                                        }
                                                    />
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => confirmDeleteUnit(unit.id)}
                                                        disabled={deleteMutation.isPending}
                                                        aria-label={`Eliminar unidad ${unit.name}`}
                                                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                    >
                                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cerrar
                    </Button>
                </DialogFooter>

                <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
                            <AlertDialogDescription>
                                ¿Estás seguro de que deseas eliminar esta unidad de medida? Esta acción no se puede deshacer.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                                onClick={executeDeleteUnit}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={deleteMutation.isPending}
                            >
                                {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
                                Eliminar
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </DialogContent>
        </Dialog>
    );
};

export default UnitOfMeasureModal;
