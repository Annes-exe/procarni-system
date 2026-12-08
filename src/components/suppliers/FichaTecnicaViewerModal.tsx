import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Image as ImageIcon, ZoomOut, ZoomIn, RotateCw, ExternalLink } from 'lucide-react';

interface FichaTecnicaViewerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
  title: string;
  imageZoom: number;
  setImageZoom: React.Dispatch<React.SetStateAction<number>>;
  imageRotation: number;
  setImageRotation: React.Dispatch<React.SetStateAction<number>>;
  isMobile: boolean;
}

const isImageFile = (url: string) =>
  /\.(jpg|jpeg|png|webp)($|\?)/i.test(url) ||
  (url.includes('/image/upload/') && !url.toLowerCase().endsWith('.pdf'));

export const FichaTecnicaViewerModal: React.FC<FichaTecnicaViewerModalProps> = ({
  open,
  onOpenChange,
  url,
  title,
  imageZoom,
  setImageZoom,
  imageRotation,
  setImageRotation,
  isMobile,
}) => {
  const getPdfEmbedUrl = (targetUrl: string) => {
    if (!targetUrl) return '';
    const isMobileDevice =
      isMobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
    if (isMobileDevice && (targetUrl.startsWith('http://') || targetUrl.startsWith('https://'))) {
      return `https://docs.google.com/viewer?url=${encodeURIComponent(targetUrl)}&embedded=true`;
    }
    return targetUrl;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[98vw] lg:max-w-7xl h-[96vh] p-0 overflow-hidden rounded-2xl border-none shadow-2xl bg-gray-950 flex flex-col text-white">
        <DialogHeader className="px-4 py-2.5 bg-gray-900 border-b border-gray-800 flex-row items-center justify-between space-y-0 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 pr-4">
            <div className="w-7 h-7 rounded-lg bg-procarni-primary/20 text-procarni-primary flex items-center justify-center shrink-0">
              {isImageFile(url) ? (
                <ImageIcon className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <FileText className="h-4 w-4 text-red-400" aria-hidden="true" />
              )}
            </div>
            <DialogTitle className="text-sm font-bold text-gray-200 truncate">
              {title || 'Visor de Ficha Técnica'}
            </DialogTitle>
            <Badge variant="outline" className="hidden sm:inline-flex text-[10px] font-mono border-gray-700 text-gray-400 py-0 h-5">
              {isImageFile(url) ? 'IMAGEN' : 'PDF'}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 mr-6">
            {isImageFile(url) && (
              <div className="flex items-center bg-gray-800 rounded-lg p-0.5 border border-gray-700">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageZoom((prev) => Math.max(prev - 25, 50))}
                  disabled={imageZoom <= 50}
                  aria-label="Alejar imagen"
                  className="h-7 w-7 text-gray-300 hover:text-white hover:bg-gray-700 rounded"
                  title="Alejar (-25%)"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <button
                  type="button"
                  onClick={() => setImageZoom(100)}
                  className="text-[11px] font-mono text-gray-300 hover:text-white px-2 min-w-[45px] text-center select-none font-semibold cursor-pointer"
                  title="Clic para restablecer zoom (100%)"
                >
                  {imageZoom}%
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageZoom((prev) => Math.min(prev + 25, 300))}
                  disabled={imageZoom >= 300}
                  aria-label="Acercar imagen"
                  className="h-7 w-7 text-gray-300 hover:text-white hover:bg-gray-700 rounded"
                  title="Acercar (+25%)"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageRotation((prev) => (prev + 90) % 360)}
                  aria-label="Rotar imagen 90 grados"
                  className="h-7 w-7 text-gray-300 hover:text-white hover:bg-gray-700 rounded ml-0.5"
                  title="Rotar imagen 90°"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            )}

            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-7 px-2.5 text-xs text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg border border-gray-700"
            >
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                <span className="hidden sm:inline">Abrir pestaña</span>
              </a>
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 w-full h-full min-h-0 bg-gray-950 relative overflow-hidden flex flex-col">
          {url ? (
            isImageFile(url) ? (
              <div
                className="w-full flex-1 overflow-auto p-4 flex items-center justify-center cursor-grab active:cursor-grabbing"
                onDoubleClick={() => setImageZoom((prev) => (prev === 100 ? 175 : 100))}
              >
                <div
                  className="transition-transform duration-200 ease-out flex items-center justify-center m-auto"
                  style={{
                    transform: `scale(${imageZoom / 100}) rotate(${imageRotation}deg)`,
                    transformOrigin: 'center center',
                  }}
                >
                  <img
                    src={url}
                    alt={title || 'Ficha Técnica'}
                    className="max-w-[85vw] max-h-[85vh] object-contain rounded shadow-2xl select-none"
                    draggable={false}
                  />
                </div>
              </div>
            ) : (
              <div className="w-full flex-1 flex flex-col relative">
                <iframe
                  src={getPdfEmbedUrl(url)}
                  className="w-full flex-1 border-none"
                  title={title || 'Visor de Ficha Técnica'}
                />
                <div className="p-3 bg-gray-900 border-t border-gray-800 flex items-center justify-between sm:hidden shrink-0">
                  <span className="text-[11px] text-gray-400">¿Deseas abrir en tu lector PDF?</span>
                  <Button
                    size="sm"
                    onClick={() => window.open(url, '_blank')}
                    className="h-8 text-xs bg-procarni-primary hover:bg-procarni-primary/90 text-white rounded-lg font-bold"
                  >
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Visor Nativo
                  </Button>
                </div>
              </div>
            )
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-full border-2 border-white/20 border-t-white animate-spin" />
              <p className="text-white/60 text-xs">Cargando documento...</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
