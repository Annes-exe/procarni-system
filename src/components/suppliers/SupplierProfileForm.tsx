import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Building2,
  Mail,
  Phone,
  Send,
  Instagram,
  Globe,
  MapPin,
  Check,
  ChevronsUpDown,
  Tag,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import SupplierBranchesManager from '@/components/SupplierBranchesManager';

const PAYMENT_TERMS_OPTIONS = [
  { value: 'Contado', label: 'Contado' },
  { value: 'Crédito', label: 'Crédito' },
  { value: 'Otro', label: 'Personalizado / Otro' },
];

export const formatPhoneNumberForWhatsApp = (rawPhone: string) => {
  const digitsOnly = rawPhone.replace(/\D/g, '');
  if (!digitsOnly.startsWith('58')) {
    return `58${digitsOnly}`;
  }
  return digitsOnly;
};

interface SupplierProfileFormProps {
  isNew: boolean;
  supplierId?: string;
  supplierName?: string;
  name: string;
  setName: (val: string) => void;
  rif: string;
  setRif: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  phone2: string;
  setPhone2: (val: string) => void;
  instagram: string;
  setInstagram: (val: string) => void;
  website: string;
  setWebsite: (val: string) => void;
  address: string;
  onAddressChange: (val: string) => void;
  state: string;
  setState: (val: string) => void;
  city: string;
  setCity: (val: string) => void;
  rubros: string;
  setRubros: (val: string) => void;
  openLocationPopover: boolean;
  setOpenLocationPopover: (val: boolean) => void;
  municipalitiesFlat: Array<{ city: string; state: string; label: string }>;
  paymentTerms: string;
  onPaymentTermsChange: (val: string) => void;
  customPaymentTerms: string;
  setCustomPaymentTerms: (val: string) => void;
  creditDays: number;
  setCreditDays: (val: number) => void;
  isActive: boolean;
  setIsActive: (val: boolean) => void;
  alertComment: string;
  setAlertComment: (val: string) => void;
}

export const SupplierProfileForm: React.FC<SupplierProfileFormProps> = ({
  isNew,
  supplierId,
  supplierName,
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
  onAddressChange,
  state,
  setState,
  city,
  setCity,
  rubros,
  setRubros,
  openLocationPopover,
  setOpenLocationPopover,
  municipalitiesFlat,
  paymentTerms,
  onPaymentTermsChange,
  customPaymentTerms,
  setCustomPaymentTerms,
  creditDays,
  setCreditDays,
  isActive,
  setIsActive,
  alertComment,
  setAlertComment,
}) => {
  return (
    <div className="col-span-12 lg:col-span-9 space-y-8">
      {/* 1. FICHA Y CONFIGURACIÓN DEL PROVEEDOR */}
      <section className="bg-white/70 backdrop-blur-xl ring-1 ring-white/60 p-8 rounded-[2rem] shadow-2xl shadow-gray-200/50 space-y-6">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <Building2 className="h-5 w-5 text-procarni-primary" aria-hidden="true" />
          <h3 className="font-extrabold text-lg text-procarni-dark tracking-tight">Ficha y Datos del Proveedor</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Nombre / Razón Social */}
          <div className="space-y-1.5 col-span-1 md:col-span-2">
            <Label htmlFor="supplierName" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Nombre o Razón Social <span className="text-red-500">*</span>
            </Label>
            <Input
              id="supplierName"
              placeholder="Ej: DISTRIBUIDORA CARNICA C.A."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm font-semibold focus:ring-procarni-primary/20"
            />
          </div>

          {/* RIF */}
          <div className="space-y-1.5">
            <Label htmlFor="supplierRif" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              RIF Fiscal (Ej: J-12345678-9 o SR)
            </Label>
            <Input
              id="supplierRif"
              placeholder="Ej: J-12345678-9 o SR"
              value={rif}
              onChange={(e) => setRif(e.target.value.toUpperCase())}
              className="bg-slate-50/50 border-slate-200 rounded-xl h-11 font-mono text-sm uppercase focus:ring-procarni-primary/20"
            />
          </div>

          {/* Correo Electrónico */}
          <div className="space-y-1.5">
            <Label htmlFor="supplierEmail" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Correo Electrónico
            </Label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <Input
                id="supplierEmail"
                type="email"
                placeholder="ventas@proveedor.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm focus:ring-procarni-primary/20"
              />
            </div>
          </div>

          {/* Teléfono 1 */}
          <div className="space-y-1.5">
            <Label htmlFor="supplierPhone" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Teléfono Principal <span className="text-red-500 font-bold">*</span>
            </Label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
                <Input
                  id="supplierPhone"
                  placeholder="0414-1234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-10 bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm font-mono focus:ring-procarni-primary/20"
                />
              </div>
              {phone && (
                <a
                  href={`https://wa.me/${formatPhoneNumberForWhatsApp(phone)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-procarni-secondary hover:bg-emerald-100 transition-colors shrink-0"
                  aria-label="Abrir teléfono principal en WhatsApp"
                  title="Abrir en WhatsApp"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Teléfono 2 */}
          <div className="space-y-1.5">
            <Label htmlFor="supplierPhone2" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Teléfono Secundario (Opcional)
            </Label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
                <Input
                  id="supplierPhone2"
                  placeholder="0241-1234567"
                  value={phone2}
                  onChange={(e) => setPhone2(e.target.value)}
                  className="pl-10 bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm font-mono focus:ring-procarni-primary/20"
                />
              </div>
              {phone2 && (
                <a
                  href={`https://wa.me/${formatPhoneNumberForWhatsApp(phone2)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-procarni-secondary hover:bg-emerald-100 transition-colors shrink-0"
                  aria-label="Abrir teléfono secundario en WhatsApp"
                  title="Abrir en WhatsApp"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Instagram */}
          <div className="space-y-1.5">
            <Label htmlFor="supplierInstagram" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Instagram
            </Label>
            <div className="relative">
              <Instagram className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <Input
                id="supplierInstagram"
                placeholder="@proveedor_oficial"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="pl-10 bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm focus:ring-procarni-primary/20"
              />
            </div>
          </div>

          {/* Sitio Web */}
          <div className="space-y-1.5">
            <Label htmlFor="supplierWebsite" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Sitio Web / Enlace
            </Label>
            <div className="relative">
              <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <Input
                id="supplierWebsite"
                type="url"
                placeholder="https://www.proveedor.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="pl-10 bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm focus:ring-procarni-primary/20"
              />
            </div>
          </div>

          {/* Dirección */}
          <div className="space-y-1.5 col-span-1 md:col-span-2">
            <div className="flex justify-between items-center">
              <Label htmlFor="supplierAddress" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
                Dirección Fiscal / Operativa (Auto-detecta Estado y Ciudad)
              </Label>
              {(state || city) && (
                <span className="text-[10px] text-procarni-secondary font-bold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  <Check className="h-3 w-3" aria-hidden="true" /> Ubicación: {city || '—'}, {state || '—'}
                </span>
              )}
            </div>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" aria-hidden="true" />
              <Textarea
                id="supplierAddress"
                placeholder="Ej: Zona Industrial San Diego, Valencia, Edo. Carabobo..."
                value={address}
                onChange={(e) => onAddressChange(e.target.value)}
                className="pl-10 bg-slate-50/50 border-slate-200 rounded-xl min-h-[70px] text-sm focus:ring-procarni-primary/20 resize-none"
              />
            </div>
          </div>

          {/* Selector Rápido de Ciudad/Municipio de Venezuela */}
          <div className="space-y-1.5 col-span-1 md:col-span-2">
            <Label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Búsqueda / Selección de Municipio y Estado (Venezuela)
            </Label>
            <Popover open={openLocationPopover} onOpenChange={setOpenLocationPopover}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openLocationPopover}
                  className={cn(
                    'w-full justify-between bg-slate-50/50 border-slate-200 rounded-xl h-11 text-xs font-normal',
                    !city && !state && 'text-muted-foreground'
                  )}
                >
                  <div className="flex items-center gap-2 truncate">
                    <MapPin className="h-3.5 w-3.5 text-procarni-primary shrink-0" aria-hidden="true" />
                    <span className="truncate font-medium text-slate-800">
                      {city || state
                        ? `${city || 'Ciudad'}, ${state || 'Estado'}`
                        : 'Buscar o seleccionar municipio / estado...'}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-[340px] sm:w-[420px] p-0 bg-white shadow-2xl rounded-2xl border border-slate-100"
                align="start"
              >
                <Command>
                  <CommandInput placeholder="Escribe municipio, ciudad o estado..." className="h-10 text-xs" />
                  <CommandList className="max-h-60 overflow-y-auto">
                    <CommandEmpty className="p-4 text-xs text-muted-foreground text-center">
                      No se encontraron ubicaciones coincidentes.
                    </CommandEmpty>
                    <CommandGroup>
                      {municipalitiesFlat.map((loc) => (
                        <CommandItem
                          key={`${loc.city}-${loc.state}`}
                          value={loc.label}
                          className="text-xs cursor-pointer py-2.5"
                          onSelect={() => {
                            setCity(loc.city);
                            setState(loc.state);
                            setOpenLocationPopover(false);
                            toast.success(`Ubicación seleccionada: ${loc.city}, ${loc.state}`);
                          }}
                        >
                          <Check
                            className={cn(
                              'mr-2 h-3.5 w-3.5 text-procarni-secondary',
                              city === loc.city && state === loc.state ? 'opacity-100' : 'opacity-0'
                            )}
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-slate-800">{loc.city}</span>
                          <span className="text-slate-400 ml-1.5">({loc.state})</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Rubro / Especialidad */}
          <div className="space-y-1.5 col-span-1 md:col-span-2">
            <Label
              htmlFor="supplierRubros"
              className="text-[10px] uppercase tracking-wider font-semibold text-gray-500 flex items-center gap-1.5"
            >
              <Tag className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> Rubro / Especialidad (Opcional)
            </Label>
            <div className="relative">
              <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <Input
                id="supplierRubros"
                placeholder="Ej: Carnes, Empaques, Ferretería, Químicos, Insumos de Limpieza..."
                value={rubros}
                onChange={(e) => setRubros(e.target.value)}
                className="pl-10 bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm focus:ring-procarni-primary/20"
              />
            </div>
          </div>

          {/* Términos de Pago */}
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Términos de Pago
            </Label>
            <Select value={paymentTerms} onValueChange={onPaymentTermsChange}>
              <SelectTrigger
                aria-label="Términos de Pago"
                className="bg-slate-50/50 border-slate-200 rounded-xl h-11 focus:ring-procarni-primary/20"
              >
                <SelectValue placeholder="Seleccione Términos" />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_TERMS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Días de Crédito */}
          <div className="space-y-1.5">
            <Label htmlFor="creditDays" className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Días de Crédito {paymentTerms === 'Crédito' && <span className="text-procarni-primary font-bold">*</span>}
            </Label>
            <Input
              id="creditDays"
              type="number"
              min="0"
              placeholder="Ej: 15, 30..."
              value={paymentTerms === 'Crédito' ? creditDays || '' : 0}
              onChange={(e) => setCreditDays(parseInt(e.target.value, 10) || 0)}
              disabled={paymentTerms !== 'Crédito'}
              className="bg-slate-50/50 border-slate-200 rounded-xl h-11 font-mono text-sm focus:ring-procarni-primary/20 disabled:opacity-50"
            />
          </div>

          {/* Términos Personalizados si aplica */}
          {paymentTerms === 'Otro' && (
            <div className="space-y-1.5 col-span-1 md:col-span-2 animate-in fade-in">
              <Label
                htmlFor="customPaymentTerms"
                className="text-[10px] uppercase tracking-wider font-semibold text-gray-500"
              >
                Detalle de Términos Personalizados <span className="text-procarni-primary font-bold">*</span>
              </Label>
              <Input
                id="customPaymentTerms"
                placeholder="Ej: 50% anticipo, 50% contra entrega..."
                value={customPaymentTerms}
                onChange={(e) => setCustomPaymentTerms(e.target.value)}
                className="bg-slate-50/50 border-slate-200 rounded-xl h-11 text-sm focus:ring-procarni-primary/20"
              />
            </div>
          )}

          {/* Nota o Alerta Especial */}
          <div className="space-y-1.5 col-span-1 md:col-span-2">
            <Label
              htmlFor="alertComment"
              className="text-[10px] uppercase tracking-wider font-semibold text-amber-600 flex items-center gap-1.5"
            >
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" /> Alerta o Nota Especial para Compras (Opcional)
            </Label>
            <Textarea
              id="alertComment"
              placeholder="Ej: No despacha viernes después de las 2pm / Requiere confirmación bancaria previa..."
              value={alertComment}
              onChange={(e) => setAlertComment(e.target.value)}
              className="bg-amber-50/30 border-amber-200/60 rounded-xl min-h-[60px] text-xs focus:ring-amber-500/20 resize-none"
            />
          </div>

          {/* Estado del Proveedor */}
          <div className="col-span-1 md:col-span-2 flex items-center justify-between p-4 bg-slate-50/70 rounded-2xl border border-slate-100">
            <div className="space-y-0.5 pr-4">
              <p className="font-bold text-sm text-procarni-dark">
                Estado del Proveedor: {isActive ? 'Activo' : 'Inactivo'}
              </p>
              <p className="text-[11px] text-gray-500">
                {isActive
                  ? 'El proveedor está habilitado para cotizaciones y órdenes. Desactívalo si no se puede eliminar.'
                  : 'El proveedor está inactivo. Al guardar, se archivarán sus SCs y OCs activas.'}
              </p>
            </div>
            <Switch
              checked={isActive}
              onCheckedChange={setIsActive}
              aria-label="Estado activo del proveedor"
              className="data-[state=checked]:bg-procarni-secondary shrink-0"
            />
          </div>
        </div>
      </section>

      {/* 2. SEDES Y SUCURSALES DEL PROVEEDOR */}
      {!isNew && supplierId && (
        <section className="bg-white/70 backdrop-blur-xl ring-1 ring-white/60 p-6 sm:p-8 rounded-[2rem] shadow-2xl shadow-gray-200/50 space-y-6">
          <SupplierBranchesManager supplierId={supplierId} supplierName={supplierName || ''} />
        </section>
      )}
    </div>
  );
};
