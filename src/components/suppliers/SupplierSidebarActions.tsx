import React from 'react';
import { Button } from '@/components/ui/button';
import {
  Save,
  FileText,
  ShoppingCart,
  FileUp,
  Send,
  Phone,
  Mail,
  Globe,
  Instagram,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SupplierDetailsData } from '@/hooks/useSupplierDetails';
import { formatPhoneNumberForWhatsApp } from './SupplierProfileForm';

interface SupplierSidebarActionsProps {
  isNew: boolean;
  isSaving: boolean;
  supplier: SupplierDetailsData | null | undefined;
  phone: string;
  phone2: string;
  email: string;
  website: string;
  instagram: string;
  onSaveChanges: () => void;
}

export const SupplierSidebarActions: React.FC<SupplierSidebarActionsProps> = ({
  isNew,
  isSaving,
  supplier,
  phone,
  phone2,
  email,
  website,
  instagram,
  onSaveChanges,
}) => {
  const navigate = useNavigate();

  return (
    <div className="col-span-12 lg:col-span-3 space-y-6">
      {/* Actions Card */}
      <div className="p-6 bg-white/70 backdrop-blur-xl ring-1 ring-white/60 rounded-[2rem] shadow-xl shadow-gray-200/50 space-y-4">
        <h4 className="font-extrabold text-procarni-dark uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100">
          Acciones del Proveedor
        </h4>

        <div className="space-y-3 pt-1">
          <Button
            disabled={isSaving}
            onClick={onSaveChanges}
            className="w-full bg-procarni-primary hover:bg-procarni-primary/95 text-white py-6 rounded-2xl font-bold shadow-lg shadow-procarni-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {isSaving ? (isNew ? 'Creando...' : 'Guardando...') : isNew ? 'Crear Proveedor' : 'Guardar Cambios'}
          </Button>

          {!isNew && (
            <>
              <Button
                onClick={() => navigate('/generate-quote', { state: { supplier } })}
                className="w-full bg-white text-procarni-dark hover:bg-slate-50 py-5 rounded-2xl font-bold hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs border border-slate-200"
              >
                <FileText className="h-4 w-4 text-procarni-blue" aria-hidden="true" />
                Generar Cotización (SC)
              </Button>

              <Button
                onClick={() => navigate('/generate-po', { state: { supplier } })}
                className="w-full bg-white text-procarni-dark hover:bg-slate-50 py-5 rounded-2xl font-bold hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs border border-slate-200"
              >
                <ShoppingCart className="h-4 w-4 text-procarni-secondary" aria-hidden="true" />
                Generar Orden Compra (OC)
              </Button>

              <Button
                onClick={() => navigate('/ficha-tecnica-upload')}
                variant="ghost"
                className="w-full text-slate-600 hover:text-procarni-primary py-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
              >
                <FileUp className="h-4 w-4" aria-hidden="true" />
                Subir Ficha Técnica
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Quick Contact Card */}
      {!isNew && (
        <div className="p-6 bg-white/70 backdrop-blur-xl ring-1 ring-white/60 rounded-[2rem] shadow-md border border-slate-100 space-y-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">Contacto Rápido</span>

          <div className="space-y-2 text-xs">
            {phone ? (
              <a
                href={`https://wa.me/${formatPhoneNumberForWhatsApp(phone)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100 text-emerald-800 font-semibold transition-colors group"
                title="WhatsApp (Teléfono Principal)"
              >
                <div className="flex items-center gap-2 truncate">
                  <Send className="h-3.5 w-3.5 text-procarni-secondary" aria-hidden="true" />
                  <span className="truncate font-mono">{phone}</span>
                  <span className="text-[9px] font-bold uppercase bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-md">
                    Ppal
                  </span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70 group-hover:opacity-100" aria-hidden="true" />
              </a>
            ) : null}

            {phone2 ? (
              <a
                href={`https://wa.me/${formatPhoneNumberForWhatsApp(phone2)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/30 hover:bg-emerald-50/70 border border-emerald-100/80 text-emerald-800 font-semibold transition-colors group"
                title="WhatsApp (Teléfono Secundario)"
              >
                <div className="flex items-center gap-2 truncate">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="truncate font-mono">{phone2}</span>
                  <span className="text-[9px] font-bold uppercase bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md">
                    Sec
                  </span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70 group-hover:opacity-100" aria-hidden="true" />
              </a>
            ) : null}

            {email ? (
              <a
                href={`mailto:${email}`}
                className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/50 hover:bg-blue-50 border border-blue-100 text-procarni-blue font-semibold transition-colors group"
              >
                <div className="flex items-center gap-2 truncate">
                  <Mail className="h-3.5 w-3.5 text-procarni-blue" aria-hidden="true" />
                  <span className="truncate">{email}</span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70 group-hover:opacity-100" aria-hidden="true" />
              </a>
            ) : null}

            {website ? (
              <a
                href={website.startsWith('http') ? website : `https://${website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold transition-colors group"
              >
                <div className="flex items-center gap-2 truncate">
                  <Globe className="h-3.5 w-3.5 text-procarni-blue" aria-hidden="true" />
                  <span className="truncate">{website.replace(/^https?:\/\//, '')}</span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70 group-hover:opacity-100" aria-hidden="true" />
              </a>
            ) : null}

            {instagram ? (
              <a
                href={`https://instagram.com/${instagram.replace(/^@/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-pink-50/50 hover:bg-pink-50 border border-pink-100 text-pink-800 font-semibold transition-colors group"
              >
                <div className="flex items-center gap-2 truncate">
                  <Instagram className="h-3.5 w-3.5 text-pink-600" aria-hidden="true" />
                  <span className="truncate">@{instagram.replace(/^@/, '')}</span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70 group-hover:opacity-100" aria-hidden="true" />
              </a>
            ) : null}

            {!phone && !phone2 && !email && !website && !instagram && (
              <p className="text-gray-400 text-[11px] italic">Sin información de contacto registrada.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
