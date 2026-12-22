import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Shield,
  ShieldCheck,
  SwitchCamera,
  Trash2,
  X,
} from 'lucide-react';
import { UploadedPhoto } from '../../types';
import {
  CamaroSilhouette,
  CameraSilhouetteOverlay,
  SilhouetteType,
} from './CamaroSilhouettes';
import {
  compressImageFile,
  compressVideoFrame,
} from '../../utils/imageCompressor';

const MOBILE_PERMISSIONS_STORAGE_KEY = 'shitbid_mobile_photo_permissions_v1';

interface StoredMobilePermissions {
  promptAccepted: boolean;
  cameraAllowed: boolean;
}

function readStoredMobilePermissions(): StoredMobilePermissions {
  try {
    const raw = window.localStorage.getItem(MOBILE_PERMISSIONS_STORAGE_KEY);
    if (!raw) return { promptAccepted: false, cameraAllowed: false };
    const parsed = JSON.parse(raw) as Partial<StoredMobilePermissions>;
    return {
      promptAccepted: Boolean(parsed.promptAccepted),
      cameraAllowed: Boolean(parsed.cameraAllowed),
    };
  } catch {
    return { promptAccepted: false, cameraAllowed: false };
  }
}

function saveStoredMobilePermissions(state: StoredMobilePermissions): void {
  try {
    window.localStorage.setItem(MOBILE_PERMISSIONS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar errores de almacenamiento privado
  }
}

function detectIsMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  const isMobileUA =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const navWithUAData = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };
  const isUADataMobile = Boolean(navWithUAData.userAgentData?.mobile);
  const isTouchOnlyViewport =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches &&
    window.matchMedia('(hover: none)').matches &&
    window.innerWidth <= 1024;

  return isMobileUA || isUADataMobile || isTouchOnlyViewport;
}

interface PhotoUploadBoxProps {
  title: string;
  description?: string;
  silhouette: SilhouetteType;
  photo: UploadedPhoto | null;
  required?: boolean;
  allowPlateMask?: boolean;
  disableCameraGuide?: boolean;
  compact?: boolean;
  onChange: (photo: UploadedPhoto | null) => void;
}

export const PhotoUploadBox: React.FC<PhotoUploadBoxProps> = ({
  title,
  description,
  silhouette,
  photo,
  required = false,
  allowPlateMask = true,
  disableCameraGuide = false,
  compact = false,
  onChange,
}) => {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isMobile, setIsMobile] = useState<boolean>(() => detectIsMobileDevice());

  // Solo fotos con silueta del vehículo (exterior, ruedas, interior, motor) Y solo en versión móvil
  const isVehicleSilhouette = silhouette !== 'document';
  const useMobileCameraFlow = isVehicleSilhouette && isMobile;

  // Sin guía translúcida en el visor para fotografías de detalles de daños/defectos
  const hasCameraGuide =
    !disableCameraGuide &&
    silhouette !== 'camaro_damage' &&
    silhouette !== 'damage_scratch' &&
    silhouette !== 'damage_dent' &&
    silhouette !== 'damage_rust' &&
    silhouette !== 'damage_paint' &&
    silhouette !== 'damage_glass' &&
    silhouette !== 'damage_bumper' &&
    silhouette !== 'int_defects';

  const [showMobileModal, setShowMobileModal] = useState(false);
  const [modalStep, setModalStep] = useState<'permissions' | 'source' | 'camera'>('permissions');
  const [requestingPermissions, setRequestingPermissions] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [showGuideOverlay, setShowGuideOverlay] = useState(true);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    const updateDeviceType = () => setIsMobile(detectIsMobileDevice());
    window.addEventListener('resize', updateDeviceType);
    window.addEventListener('orientationchange', updateDeviceType);
    return () => {
      window.removeEventListener('resize', updateDeviceType);
      window.removeEventListener('orientationchange', updateDeviceType);
    };
  }, []);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const handleCloseAllModals = () => {
    stopCameraStream();
    setShowMobileModal(false);
    setCameraError(null);
    setCameraLoading(false);
    setRequestingPermissions(false);
  };

  const handleOpenPicker = () => {
    // En escritorio/PC o en documentos/facturas se abre siempre la carga estándar de archivos
    if (!useMobileCameraFlow) {
      galleryInputRef.current?.click();
      return;
    }

    setCameraError(null);
    const saved = readStoredMobilePermissions();
    setModalStep(saved.promptAccepted ? 'source' : 'permissions');
    setShowMobileModal(true);
  };

  const handleGrantMobilePermissions = async () => {
    setRequestingPermissions(true);
    setCameraError(null);

    let cameraAllowed = false;
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const probeStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        probeStream.getTracks().forEach((track) => track.stop());
        cameraAllowed = true;
      } catch (err) {
        const errorName = err instanceof DOMException ? err.name : '';
        if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
          setCameraError(
            'Has denegado el permiso de cámara en el navegador. Puedes activar el permiso en los ajustes del móvil o cargar fotos desde tu galería.'
          );
        } else {
          setCameraError(
            'No se pudo comprobar la cámara integrada. Puedes usar la cámara del teléfono o elegir una foto desde tu galería.'
          );
        }
      }
    }

    saveStoredMobilePermissions({
      promptAccepted: true,
      cameraAllowed,
    });
    setRequestingPermissions(false);
    setModalStep('source');
  };

  const handleOnlyGalleryPermission = () => {
    saveStoredMobilePermissions({
      promptAccepted: true,
      cameraAllowed: false,
    });
    setShowMobileModal(false);
    galleryInputRef.current?.click();
  };

  const startLiveCamera = async (mode: 'environment' | 'user') => {
    setCameraError(null);
    setCameraLoading(true);
    stopCameraStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraLoading(false);
      setCameraError(
        'Tu navegador móvil no permite abrir el visor en directo aquí. Puedes abrir la cámara del teléfono o elegir una foto de tu galería.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      streamRef.current = stream;
      saveStoredMobilePermissions({ promptAccepted: true, cameraAllowed: true });
      setModalStep('camera');

      requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(() => {
            // Reproducción automática gestionada con playsInline + muted
          });
        }
      });
    } catch (err) {
      const errorName = err instanceof DOMException ? err.name : '';
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setCameraError(
          'Permiso de cámara denegado. Concede acceso a la cámara en tu navegador o selecciona una foto desde la galería de tu teléfono.'
        );
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setCameraError(
          'No se ha encontrado ninguna cámara disponible en este teléfono. Puedes cargar la foto desde tu galería.'
        );
      } else {
        setCameraError(
          'No se pudo abrir la cámara en directo. Puedes usar la cámara del teléfono o cargar una foto desde tu galería.'
        );
      }
    } finally {
      setCameraLoading(false);
    }
  };

  const compressionOptions =
    silhouette === 'document'
      ? { maxDimension: 1400, targetMaxBytes: 185 * 1024, initialQuality: 0.84 }
      : { maxDimension: 1280, targetMaxBytes: 145 * 1024, initialQuality: 0.82 };

  const handleCaptureFromVideo = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    try {
      const compressed = compressVideoFrame(
        video,
        `camara-${silhouette}`,
        compressionOptions
      );
      onChange({
        id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl: compressed.dataUrl,
        fileName: compressed.fileName,
        maskPlate: allowPlateMask,
      });
    } catch {
      setCameraError('No se pudo procesar la captura. Inténtalo de nuevo.');
      return;
    }

    handleCloseAllModals();
  };

  const handleToggleCameraFacing = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    void startLiveCamera(nextMode);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file, compressionOptions);
      onChange({
        id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl: compressed.dataUrl,
        fileName: compressed.fileName,
        maskPlate: allowPlateMask,
      });
    } catch {
      setCameraError(
        'No se pudo procesar la imagen seleccionada. Prueba con otro archivo de imagen.'
      );
    } finally {
      setIsCompressing(false);
      handleCloseAllModals();
    }
  };

  const togglePlateMask = () => {
    if (!photo) return;
    onChange({
      ...photo,
      maskPlate: !photo.maskPlate,
    });
  };

  return (
    <div
      className={`bg-white rounded-[16px] border-2 ${
        photo
          ? 'border-[#00B5C2]/55 bg-[#FBFDFE]'
          : 'border-dashed border-[#C7D1DA] hover:border-[#00B5C2]'
      } transition-colors ${compact ? 'p-2.5' : 'p-3'}`}
    >
      {/* Selector estándar de archivos / galería */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Respaldo de cámara nativa solo en versión móvil y solo para siluetas del coche */}
      {useMobileCameraFlow && (
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
      )}

      {!photo ? (
        <button
          type="button"
          onClick={handleOpenPicker}
          className="w-full flex flex-col items-center text-center gap-2 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] rounded-xl"
        >
          <CamaroSilhouette
            type={silhouette}
            className={
              silhouette === 'wheel'
                ? 'w-20 h-20'
                : compact
                ? 'w-32 h-20'
                : 'w-40 h-24'
            }
          />
          <div>
            <p className="text-xs sm:text-[13px] font-extrabold text-[#111315] leading-tight">
              {title}
              {required && <span className="text-[#00A8B5] ml-1">*</span>}
            </p>
            {description && (
              <p className="text-[11px] text-[#606A73] mt-0.5 leading-snug">
                {description}
              </p>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D8F5F7] text-[#0B0C0E] font-extrabold text-[11px] whitespace-nowrap">
            <Camera className="w-3.5 h-3.5 text-[#009AA6]" strokeWidth={2.4} />
            {isCompressing ? 'Optimizando foto...' : '+ Añadir foto'}
          </span>
        </button>
      ) : (
        <div className="space-y-2">
          <div className="relative w-full aspect-[4/3] rounded-[12px] overflow-hidden bg-[#111315]">
            <img
              src={photo.dataUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
            {allowPlateMask && photo.maskPlate && (
              <div
                title="Simulación visual de ocultación de matrícula con placa SHITBID"
                className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-[#0B0C0E]/95 border border-[#00C2D1] px-2.5 py-0.5 rounded-[4px] shadow-md pointer-events-none"
              >
                <span className="font-logo italic font-black text-[9px] tracking-wider text-white block leading-none">
                  SHIT<span className="text-[#00C2D1]">BID</span>{' '}
                  <span className="text-[7px] font-bold">AUTOSUBASTAS</span>
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <p className="text-xs font-extrabold text-[#111315] truncate">{title}</p>
            <div className="flex items-center gap-1 shrink-0">
              {allowPlateMask && (
                <button
                  type="button"
                  onClick={togglePlateMask}
                  title="Activar/desactivar placa simulada SHITBID sobre matrícula"
                  className={`px-2 h-8 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    photo.maskPlate
                      ? 'bg-[#D8F5F7] text-[#008C96]'
                      : 'bg-[#EEF2F5] text-[#5B636B]'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  Matrícula
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenPicker}
                aria-label={`Sustituir fotografía de ${title}`}
                className="w-8 h-8 rounded-lg bg-[#EEF2F5] hover:bg-[#E1E7EC] text-[#111315] flex items-center justify-center cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                aria-label={`Eliminar fotografía de ${title}`}
                className="w-8 h-8 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flujo móvil de permisos en castellano + cámara / galería (solo fotos con silueta en móvil) */}
      {showMobileModal && useMobileCameraFlow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            modalStep === 'permissions'
              ? 'Solicitud de permisos de cámara y galería'
              : `Añadir foto: ${title}`
          }
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={handleCloseAllModals}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${
              modalStep === 'camera'
                ? 'sm:max-w-lg bg-[#0B0C0E] text-white'
                : 'sm:max-w-md bg-white text-[#111315]'
            } rounded-t-[24px] sm:rounded-[24px] overflow-hidden shadow-2xl`}
          >
            {modalStep === 'permissions' && (
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-[#D8F5F7] text-[#008C96] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-6 h-6" strokeWidth={2.2} />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#111315] leading-snug">
                        Permisos de cámara y fotos
                      </h3>
                      <p className="text-xs text-[#5B636B] mt-0.5">
                        Solo para fotografiar o subir las vistas del vehículo
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCloseAllModals}
                    aria-label="Cerrar solicitud de permisos"
                    className="w-8 h-8 rounded-full bg-[#F2F4F7] hover:bg-[#E5E9EE] flex items-center justify-center text-[#111315] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#3C444D] leading-relaxed">
                  Para añadir las fotos del coche desde tu teléfono,{' '}
                  <strong className="font-extrabold text-[#111315]">SHITBID</strong> necesita tu
                  permiso para acceder a:
                </p>

                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-[#F4F7F9] border border-black/[0.06] flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-white border border-black/[0.06] flex items-center justify-center shrink-0 text-[#009AA6]">
                      <Camera className="w-4 h-4" strokeWidth={2.4} />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#111315]">
                        Cámara del teléfono
                      </p>
                      <p className="text-[11px] text-[#5B636B] mt-0.5 leading-snug">
                        Para hacer las fotografías del exterior, ruedas, interior y motor al momento.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#F4F7F9] border border-black/[0.06] flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-white border border-black/[0.06] flex items-center justify-center shrink-0 text-[#009AA6]">
                      <FolderOpen className="w-4 h-4" strokeWidth={2.4} />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#111315]">
                        Galería y memoria de fotos
                      </p>
                      <p className="text-[11px] text-[#5B636B] mt-0.5 leading-snug">
                        Para cargar fotografías que ya tengas guardadas en la memoria de tu móvil.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={requestingPermissions}
                    onClick={() => void handleGrantMobilePermissions()}
                    className="w-full py-3.5 px-4 rounded-2xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white text-sm font-extrabold shadow-[0_4px_14px_rgba(0,181,194,0.28)] transition-all cursor-pointer disabled:opacity-60"
                  >
                    {requestingPermissions
                      ? 'Solicitando permisos...'
                      : 'Permitir cámara y galería'}
                  </button>

                  <button
                    type="button"
                    onClick={handleOnlyGalleryPermission}
                    className="w-full py-2.5 px-4 rounded-2xl bg-[#F4F7F9] hover:bg-[#E9EFF3] text-[#111315] text-xs font-extrabold border border-black/[0.07] transition-colors cursor-pointer"
                  >
                    Solo permitir acceso a la galería
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseAllModals}
                    className="w-full py-2 text-xs font-bold text-[#6B747E] hover:text-[#111315] cursor-pointer"
                  >
                    Ahora no
                  </button>
                </div>
              </div>
            )}

            {modalStep === 'source' && (
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#111315] leading-snug">
                      {title}
                    </h3>
                    {description && (
                      <p className="text-xs text-[#5B636B] mt-0.5">{description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleCloseAllModals}
                    aria-label="Cerrar selector de foto"
                    className="w-8 h-8 rounded-full bg-[#F2F4F7] hover:bg-[#E5E9EE] flex items-center justify-center text-[#111315] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {cameraError && (
                  <div className="rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] p-3 flex items-start gap-2 text-xs text-[#991B1B]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-2">
                      <p className="font-semibold leading-snug">{cameraError}</p>
                      <button
                        type="button"
                        onClick={() => nativeCameraInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-[#111315] text-white font-bold text-[11px] cursor-pointer"
                      >
                        Abrir cámara del teléfono
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={cameraLoading}
                    onClick={() => void startLiveCamera(facingMode)}
                    className="w-full p-3.5 rounded-2xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white flex items-center gap-3.5 text-left shadow-[0_4px_14px_rgba(0,181,194,0.28)] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" strokeWidth={2.4} />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-sm font-extrabold leading-tight">
                        {cameraLoading
                          ? 'Abriendo la cámara...'
                          : 'Hacer foto ahora con la cámara'}
                      </span>
                      <span className="block text-[11px] text-white/90 font-medium mt-0.5">
                        Captura la vista del coche al momento
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="w-full p-3.5 rounded-2xl bg-[#F4F7F9] hover:bg-[#E9EFF3] active:scale-[0.99] text-[#111315] border border-black/[0.08] flex items-center gap-3.5 text-left transition-all cursor-pointer"
                  >
                    <span className="w-11 h-11 rounded-xl bg-white border border-black/[0.06] flex items-center justify-center shrink-0">
                      <ImageIcon className="w-5 h-5 text-[#009AA6]" strokeWidth={2.3} />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-sm font-extrabold leading-tight">
                        Cargar desde la galería del teléfono
                      </span>
                      <span className="block text-[11px] text-[#5B636B] font-medium mt-0.5">
                        Elige una foto guardada en la memoria del móvil
                      </span>
                    </div>
                  </button>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#5B636B] pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#009AA6] shrink-0" />
                  <span>Permisos de cámara y galería configurados en este móvil.</span>
                </div>
              </div>
            )}

            {modalStep === 'camera' && (
              <div className="flex flex-col">
                <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#00D4E4] uppercase tracking-wide truncate">
                      {title}
                    </p>
                    <p className="text-[11px] text-white/75 truncate">
                      Encuadra el vehículo y pulsa el disparador
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasCameraGuide && (
                      <button
                        type="button"
                        onClick={() => setShowGuideOverlay((prev) => !prev)}
                        aria-label={
                          showGuideOverlay
                            ? 'Ocultar silueta guía'
                            : 'Mostrar silueta guía'
                        }
                        title={
                          showGuideOverlay
                            ? 'Ocultar silueta guía'
                            : 'Mostrar silueta guía'
                        }
                        className={`px-2.5 h-9 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          showGuideOverlay
                            ? 'bg-[#00B5C2]/25 text-[#00E1F2] border border-[#00D4E4]/40'
                            : 'bg-white/10 text-white/75 hover:bg-white/20'
                        }`}
                      >
                        {showGuideOverlay ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        Guía
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleToggleCameraFacing}
                      aria-label="Cambiar entre cámara trasera y frontal"
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseAllModals}
                      aria-label="Cerrar cámara"
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="relative w-full aspect-[4/3] bg-black overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />

                  {/* Silueta translúcida de guía correspondiente a la foto actual (omitida en detalles de daños) */}
                  {hasCameraGuide && showGuideOverlay && (
                    <CameraSilhouetteOverlay type={silhouette} />
                  )}

                  {/* Esquinas de encuadre del visor */}
                  <div className="pointer-events-none absolute inset-3.5">
                    <span className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#00D4E4]/80 rounded-tl-md" />
                    <span className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#00D4E4]/80 rounded-tr-md" />
                    <span className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#00D4E4]/80 rounded-bl-md" />
                    <span className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#00D4E4]/80 rounded-br-md" />
                  </div>

                  {/* Etiqueta flotante sutil de referencia */}
                  {hasCameraGuide && showGuideOverlay && (
                    <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/55 backdrop-blur-sm border border-white/15">
                      <span className="text-[10px] font-bold text-white/95 whitespace-nowrap">
                        Alinea el encuadre con la silueta · {title}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-[#0B0C0E] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      stopCameraStream();
                      setModalStep('source');
                      galleryInputRef.current?.click();
                    }}
                    className="px-3.5 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-[#00D4E4]" />
                    Galería
                  </button>

                  <button
                    type="button"
                    onClick={handleCaptureFromVideo}
                    aria-label="Hacer fotografía"
                    className="w-16 h-16 rounded-full bg-white p-1.5 shadow-[0_0_0_3px_rgba(0,181,194,0.85)] active:scale-95 transition-transform cursor-pointer"
                  >
                    <span className="w-full h-full rounded-full bg-[#00B5C2] flex items-center justify-center text-white">
                      <Camera className="w-6 h-6" strokeWidth={2.5} />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseAllModals}
                    className="px-3.5 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

