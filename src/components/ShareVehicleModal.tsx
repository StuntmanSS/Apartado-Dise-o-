import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Instagram,
  Link2,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { Vehicle } from '../types';
import { formatEuro } from '../data/vehicles';
import { ShitbidLogo } from './ShitbidLogo';

export function buildVehicleShareUrl(vehicleId: string): string {
  if (typeof window === 'undefined') {
    return `?vehiculo=${encodeURIComponent(vehicleId)}`;
  }
  const url = new URL(window.location.href);
  url.searchParams.set('vehiculo', vehicleId);
  return url.toString();
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Continuar con respaldo clásico
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

interface ShareVehicleModalProps {
  vehicle: Vehicle;
  onClose: () => void;
}

export const ShareVehicleModal: React.FC<ShareVehicleModalProps> = ({
  vehicle,
  onClose,
}) => {
  const [copiedMode, setCopiedMode] = useState<'none' | 'link' | 'instagram'>('none');
  const [nativeFeedback, setNativeFeedback] = useState<string | null>(null);

  const shareUrl = buildVehicleShareUrl(vehicle.id);
  const shareTitle = `${vehicle.name} · SHITBID AUTOSUBASTAS`;
  const shareText = `Mira este ${vehicle.name} en subasta en SHITBID AUTOSUBASTAS (puja actual: ${formatEuro(vehicle.currentBid)}).`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedMode('link');
      setNativeFeedback(null);
      window.setTimeout(() => setCopiedMode('none'), 2600);
    }
  };

  const handleInstagramShare = async () => {
    // En móviles con menú nativo del sistema, Instagram aparece directamente al invocar Web Share
    if (supportsNativeShare) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        onClose();
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    // Respaldo: copiar enlace listo para pegar en mensaje directo de Instagram
    await copyTextToClipboard(shareUrl);
    setCopiedMode('instagram');
    setNativeFeedback(null);
  };

  const handleNativeShare = async () => {
    if (!supportsNativeShare) return;
    setNativeFeedback(null);
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      });
      onClose();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setNativeFeedback(
        'Tu navegador bloqueó el menú nativo aquí. Usa WhatsApp, Telegram o Copiar enlace.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Compartir ${vehicle.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-[24px] sm:rounded-[24px] overflow-hidden shadow-2xl"
      >
        {/* Cabecera en azul turquesa SHITBID */}
        <div className="bg-[#00B5C2] px-5 py-4 text-white border-b border-[#009AA6]/30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-white/20 border border-white/30 text-white flex items-center justify-center shrink-0">
                <Share2 className="w-4 h-4" strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white leading-tight">
                  Compartir subasta
                </h3>
                <p className="text-[11px] text-white/90 truncate">
                  Envía el enlace directo a esta ficha
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana de compartir"
              className="w-8 h-8 rounded-full bg-white/18 hover:bg-white/28 flex items-center justify-center text-white shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Mini tarjeta del vehículo */}
          <div className="flex items-center gap-3 rounded-2xl bg-[#F6F8FA] border border-black/[0.06] p-2.5">
            <img
              src={vehicle.imageUrl}
              alt={vehicle.imageAlt}
              referrerPolicy="no-referrer"
              className="w-16 h-12 rounded-xl object-cover shrink-0 bg-[#E6EAEE]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-[#111315] truncate">
                {vehicle.name}
              </p>
              <p className="text-xs font-extrabold text-[#009AA6] tabular-nums mt-0.5">
                {vehicle.auctionStatus === 'upcoming' ? 'Salida: ' : 'Puja actual: '}
                {formatEuro(vehicle.currentBid)}
              </p>
            </div>
            <div className="scale-[0.65] origin-right shrink-0 hidden xs:block">
              <ShitbidLogo variant="onLight" size="header" />
            </div>
          </div>

          {/* Canales rápidos: WhatsApp, Instagram DM, Telegram, Copiar enlace */}
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#86EFAC]/70 text-[#14532D] transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <span className="block text-xs font-extrabold leading-tight">
                  WhatsApp
                </span>
                <span className="block text-[10.5px] opacity-80 truncate">
                  Enviar por chat
                </span>
              </div>
            </a>

            <button
              type="button"
              onClick={() => void handleInstagramShare()}
              className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FDF2F8] hover:bg-[#FCE7F3] border border-[#F9A8D4]/70 text-[#831843] transition-colors text-left cursor-pointer"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shrink-0">
                <Instagram className="w-4 h-4" strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <span className="block text-xs font-extrabold leading-tight">
                  Instagram
                </span>
                <span className="block text-[10.5px] opacity-80 truncate">
                  Mensaje directo
                </span>
              </div>
            </button>

            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#93C5FD]/70 text-[#1E3A8A] transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#229ED9] text-white flex items-center justify-center shrink-0">
                <Send className="w-4 h-4" strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <span className="block text-xs font-extrabold leading-tight">
                  Telegram
                </span>
                <span className="block text-[10.5px] opacity-80 truncate">
                  Enviar enlace
                </span>
              </div>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#EFFBFC] hover:bg-[#DDF5F7] border border-[#00B5C2]/35 text-[#111315] transition-colors text-left cursor-pointer"
            >
              <span className="w-9 h-9 rounded-xl bg-[#00B5C2] text-white flex items-center justify-center shrink-0">
                {copiedMode === 'link' ? (
                  <Check className="w-4 h-4" strokeWidth={2.8} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={2.3} />
                )}
              </span>
              <div className="min-w-0">
                <span className="block text-xs font-extrabold leading-tight">
                  {copiedMode === 'link' ? '¡Copiado!' : 'Copiar enlace'}
                </span>
                <span className="block text-[10.5px] text-[#5B636B] truncate">
                  URL de la ficha
                </span>
              </div>
            </button>
          </div>

          {/* Aviso específico cuando se copia para Instagram Direct */}
          {copiedMode === 'instagram' && (
            <div className="rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] px-3.5 py-2.5 text-xs text-[#831843] space-y-1.5">
              <p className="font-bold leading-snug">
                Enlace copiado. Pégalo directamente en un mensaje directo de Instagram.
              </p>
              <a
                href="https://www.instagram.com/direct/inbox/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-extrabold underline"
              >
                Abrir bandeja de Instagram
              </a>
            </div>
          )}

          {nativeFeedback && (
            <p className="text-[11px] font-semibold text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-3 py-2">
              {nativeFeedback}
            </p>
          )}

          {/* Botón de menú nativo del dispositivo (cuando el navegador lo soporta) */}
          {supportsNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="w-full py-3 px-4 rounded-2xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(0,181,194,0.28)] transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-white" strokeWidth={2.4} />
              Más aplicaciones del dispositivo
            </button>
          )}

          {/* Caja de enlace directo seleccionable */}
          <div className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] border border-black/[0.07] px-3 py-2">
            <Link2 className="w-3.5 h-3.5 text-[#5B636B] shrink-0" />
            <span className="text-[11px] font-medium text-[#3D454D] truncate flex-1 select-all">
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="text-[11px] font-extrabold text-[#009AA6] hover:underline shrink-0 cursor-pointer"
            >
              {copiedMode === 'link' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
