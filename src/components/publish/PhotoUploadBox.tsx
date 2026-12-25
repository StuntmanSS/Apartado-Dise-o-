import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { UploadedPhoto } from '../../types';
import { ShitbidLogo } from '../ShitbidLogo';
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Sin guía translúcida en el visor para documentos ni detalles de daños/defectos
  const hasCameraGuide =
    !disableCameraGuide &&
    silhouette !== 'document' &&
    silhouette !== 'camaro_damage' &&
    silhouette !== 'damage_scratch' &&
    silhouette !== 'damage_dent' &&
    silhouette !== 'damage_rust' &&
    silhouette !== 'damage_paint' &&
    silhouette !== 'damage_glass' &&
    silhouette !== 'damage_bumper' &&
    silhouette !== 'int_defects';

  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [modalStep, setModalStep] = useState<'permissions' | 'source' | 'camera'>('source');
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [visorIssue, setVisorIssue] = useState<
    null | 'iframe_blocked' | 'browser_denied' | 'in_use' | 'no_rear_camera' | 'unsupported'
  >(null);
  const [requestingPermissions, setRequestingPermissions] = useState(false);
  const [showGuideOverlay, setShowGuideOverlay] = useState(true);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActiveStream(null);
    setVideoReady(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Enlazar el MediaStream al elemento <video> garantizado tras montarse el visor
  useEffect(() => {
    if (modalStep !== 'camera' || !activeStream) return;
    const video = videoRef.current;
    if (!video) return;

    video.srcObject = activeStream;
    if (video.readyState >= 2) {
      setVideoReady(true);
    }
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Reproducción gestionada también en onLoadedMetadata
      });
    }
  }, [modalStep, activeStream]);

  const handleCloseAllModals = () => {
    stopCameraStream();
    setShowPhotoModal(false);
    setVisorIssue(null);
    setCameraError(null);
    setCameraLoading(false);
    setRequestingPermissions(false);
  };

  const handleOpenPicker = () => {
    setCameraError(null);
    setVisorIssue(null);
    setModalStep('source');
    setShowPhotoModal(true);
  };

  const startLiveCamera = async (): Promise<boolean> => {
    setCameraError(null);
    setCameraLoading(true);
    setVideoReady(false);
    setVisorIssue(null);
    stopCameraStream();

    saveStoredMobilePermissions({ promptAccepted: true, cameraAllowed: true });

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraLoading(false);
      setVisorIssue('unsupported');
      setModalStep('camera');
      return false;
    }

    try {
      let stream: MediaStream;
      try {
        // 1) Forzar estrictamente cámara trasera (nunca cámara frontal)
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { exact: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
      } catch (exactErr) {
        const exactName = exactErr instanceof DOMException ? exactErr.name : '';
        if (
          exactName === 'NotAllowedError' ||
          exactName === 'PermissionDeniedError' ||
          exactName === 'SecurityError' ||
          exactName === 'AbortError'
        ) {
          throw exactErr;
        }

        // 2) Reintento estricto sin restricción de resolución
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { exact: 'environment' } },
            audio: false,
          });
        } catch (plainExactErr) {
          const plainName =
            plainExactErr instanceof DOMException ? plainExactErr.name : '';
          if (
            plainName === 'NotAllowedError' ||
            plainName === 'PermissionDeniedError' ||
            plainName === 'SecurityError' ||
            plainName === 'AbortError'
          ) {
            throw plainExactErr;
          }

          // 3) Si el dispositivo no expone facingMode exacto (p. ej. sobremesa o driver particular),
          // buscar explícitamente dispositivo trasero y nunca alternar a frontal
          let rearDeviceId: string | undefined;
          if (navigator.mediaDevices.enumerateDevices) {
            try {
              const devices = await navigator.mediaDevices.enumerateDevices();
              const rearCam = devices.find(
                (d) =>
                  d.kind === 'videoinput' &&
                  /back|rear|traser|environment/i.test(d.label)
              );
              rearDeviceId = rearCam?.deviceId;
            } catch {
              rearDeviceId = undefined;
            }
          }

          stream = await navigator.mediaDevices.getUserMedia({
            video: rearDeviceId
              ? { deviceId: { exact: rearDeviceId } }
              : { facingMode: { ideal: 'environment' } },
            audio: false,
          });
        }
      }

      streamRef.current = stream;
      setActiveStream(stream);
      setVisorIssue(null);
      setModalStep('camera');
      return true;
    } catch (err) {
      const errorName = err instanceof DOMException ? err.name : '';
      const errorMsg = (err instanceof Error ? err.message : '').toLowerCase();
      const isInIframe =
        typeof window !== 'undefined' && window.self !== window.top;

      if (
        errorName === 'NotFoundError' ||
        errorName === 'DevicesNotFoundError' ||
        errorName === 'OverconstrainedError'
      ) {
        setVisorIssue('no_rear_camera');
      } else if (
        errorName === 'NotReadableError' ||
        errorName === 'TrackStartError'
      ) {
        setVisorIssue('in_use');
      } else {
        let permState: PermissionState | null = null;
        if (navigator.permissions && navigator.permissions.query) {
          try {
            const status = await navigator.permissions.query({
              name: 'camera' as PermissionName,
            });
            permState = status.state;
          } catch {
            permState = null;
          }
        }

        if (
          isInIframe &&
          (errorMsg.includes('policy') ||
            errorName === 'SecurityError' ||
            permState !== 'denied')
        ) {
          setVisorIssue('iframe_blocked');
        } else {
          setVisorIssue('browser_denied');
        }
      }

      setModalStep('camera');
      return false;
    } finally {
      setCameraLoading(false);
    }
  };

  // Llamada síncrona en el clic para conservar siempre el gesto de usuario del navegador
  const handleRequestLiveCamera = () => {
    setCameraError(null);
    const saved = readStoredMobilePermissions();

    if (!saved.cameraAllowed) {
      setModalStep('permissions');
      return;
    }

    void startLiveCamera();
  };

  const handleConfirmCameraPermission = () => {
    saveStoredMobilePermissions({ promptAccepted: true, cameraAllowed: true });
    setRequestingPermissions(true);
    void startLiveCamera().finally(() => {
      setRequestingPermissions(false);
    });
  };

  const handleOnlyGalleryPermission = () => {
    setShowPhotoModal(false);
    galleryInputRef.current?.click();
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
      {/* Selector estándar de archivos / galería (nunca abre la cámara nativa del teléfono) */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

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

      {/* Flujo integrado de permisos en castellano SHITBID + visor de cámara trasera / galería */}
      {showPhotoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            modalStep === 'permissions'
              ? 'Solicitud de permiso de cámara de SHITBID'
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
              <div className="overflow-hidden">
                {/* Cabecera con identidad y colores SHITBID */}
                <div className="relative bg-[#0B0C0E] px-5 pt-4 pb-4 text-white border-b-2 border-[#00B5C2]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="scale-[0.86] origin-left">
                      <ShitbidLogo variant="onDark" size="header" />
                    </div>
                    <button
                      type="button"
                      onClick={handleCloseAllModals}
                      aria-label="Cerrar solicitud de permiso de cámara"
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-[#00B5C2]/20 border border-[#00D0DF]/40 text-[#00D4E4] flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" strokeWidth={2.4} />
                    </span>
                    <div>
                      <h3 className="text-[15px] font-extrabold text-white leading-tight">
                        Permiso de cámara para la ficha
                      </h3>
                      <p className="text-[11px] text-[#A8B4BF] mt-0.5">
                        Vista solicitada: {title}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cuerpo explicativo en castellano */}
                <div className="p-5 space-y-4 bg-white">
                  <p className="text-xs text-[#2E353D] leading-relaxed">
                    Para hacer las fotografías del vehículo directamente en tu ficha,{' '}
                    <strong className="font-extrabold text-[#111315]">
                      SHITBID AUTOSUBASTAS
                    </strong>{' '}
                    necesita tu permiso para activar el visor con la{' '}
                    <strong className="font-extrabold text-[#008C96]">
                      cámara trasera
                    </strong>{' '}
                    de tu dispositivo.
                  </p>

                  <div className="rounded-2xl bg-[#EFFBFC] border border-[#00B5C2]/30 p-3.5 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#00B5C2] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Camera className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                      <p className="text-[11.5px] text-[#111315] leading-snug">
                        <strong className="font-extrabold">Solo cámara trasera:</strong>{' '}
                        captura exterior, ruedas, interior y motor con nuestra guía de encuadre.
                      </p>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#111315] text-[#00D4E4] flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </span>
                      <p className="text-[11.5px] text-[#111315] leading-snug">
                        <strong className="font-extrabold">Solo cuando tú la abres:</strong>{' '}
                        la cámara se apaga automáticamente al cerrar el visor o al hacer la foto.
                      </p>
                    </div>
                  </div>

                  {cameraError && (
                    <div className="rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] p-3 flex items-start gap-2 text-xs text-[#991B1B]">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="font-semibold leading-snug">{cameraError}</p>
                    </div>
                  )}

                  <div className="space-y-2 pt-0.5">
                    <button
                      type="button"
                      disabled={requestingPermissions || cameraLoading}
                      onClick={handleConfirmCameraPermission}
                      className="w-full py-3.5 px-4 rounded-2xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white text-sm font-extrabold tracking-wide shadow-[0_6px_16px_rgba(0,181,194,0.32)] transition-all cursor-pointer disabled:opacity-60"
                    >
                      {requestingPermissions || cameraLoading
                        ? 'Activando visor de cámara...'
                        : 'PERMITIR ACCESO A LA CÁMARA'}
                    </button>

                    <button
                      type="button"
                      onClick={handleOnlyGalleryPermission}
                      className="w-full py-2.5 px-4 rounded-2xl bg-[#F2F5F7] hover:bg-[#E6ECF0] text-[#111315] text-xs font-extrabold border border-black/[0.08] transition-colors cursor-pointer"
                    >
                      Usar la galería en su lugar
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCameraError(null);
                        setModalStep('source');
                      }}
                      className="w-full py-1.5 text-xs font-bold text-[#606A73] hover:text-[#111315] cursor-pointer"
                    >
                      Volver
                    </button>
                  </div>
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
                    <p className="font-semibold leading-snug">{cameraError}</p>
                  </div>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={cameraLoading}
                    onClick={handleRequestLiveCamera}
                    className="w-full p-3.5 rounded-2xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white flex items-center gap-3.5 text-left shadow-[0_4px_14px_rgba(0,181,194,0.28)] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" strokeWidth={2.4} />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-sm font-extrabold leading-tight">
                        {cameraLoading
                          ? 'Abriendo visor de cámara...'
                          : 'Hacer foto ahora con la cámara'}
                      </span>
                      <span className="block text-[11px] text-white/90 font-medium mt-0.5">
                        Abre el visor integrado con cámara trasera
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
                        Cargar desde la galería
                      </span>
                      <span className="block text-[11px] text-[#5B636B] font-medium mt-0.5">
                        Elige una fotografía guardada en tu dispositivo
                      </span>
                    </div>
                  </button>
                </div>

                {readStoredMobilePermissions().cameraAllowed && (
                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#5B636B] pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#009AA6] shrink-0" />
                    <span>Permiso de cámara trasera activo.</span>
                  </div>
                )}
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
                      Cámara trasera · Encuadra y pulsa el disparador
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
                      onClick={handleCloseAllModals}
                      aria-label="Cerrar cámara"
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="relative w-full aspect-[4/3] bg-[#0B0C0E] overflow-hidden">
                  {visorIssue === null ? (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        onLoadedMetadata={(e) => {
                          e.currentTarget.play().catch(() => {});
                          setVideoReady(true);
                        }}
                        onCanPlay={() => setVideoReady(true)}
                        onPlaying={() => setVideoReady(true)}
                        className="w-full h-full object-cover"
                      />

                      {!videoReady && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0B0C0E]/90 text-white">
                          <Camera className="w-7 h-7 text-[#00D4E4] animate-pulse" />
                          <span className="text-xs font-bold text-white/85">
                            Iniciando cámara trasera en el visor...
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,181,194,0.14),rgba(11,12,14,0.96))] flex flex-col items-center justify-center px-5 py-4 text-center z-10">
                      <div className="max-w-[290px] space-y-2.5 bg-[#0B0C0E]/85 backdrop-blur-sm border border-[#00D4E4]/30 rounded-2xl p-4">
                        <p className="text-xs font-extrabold text-white leading-snug">
                          {visorIssue === 'iframe_blocked'
                            ? 'La vista previa integrada bloquea la cámara trasera en directo.'
                            : visorIssue === 'browser_denied'
                            ? 'El navegador mantiene bloqueado el acceso a la cámara trasera.'
                            : visorIssue === 'in_use'
                            ? 'La cámara trasera está siendo usada por otra aplicación.'
                            : visorIssue === 'no_rear_camera'
                            ? 'No se ha detectado una cámara trasera disponible.'
                            : 'Este navegador no permite vídeo en directo en el visor.'}
                        </p>
                        <p className="text-[11px] text-white/75 leading-snug">
                          {visorIssue === 'iframe_blocked'
                            ? 'Abre la app directamente en una pestaña del navegador para usar la cámara trasera desde nuestro visor con guía.'
                            : visorIssue === 'browser_denied'
                            ? 'Activa el permiso de cámara en el icono de ajustes de la barra del navegador y pulsa reintentar.'
                            : 'Cierra otras apps que usen la cámara o selecciona la foto desde tu galería.'}
                        </p>
                        <div className="flex flex-col gap-2 pt-1">
                          <button
                            type="button"
                            disabled={cameraLoading}
                            onClick={() => void startLiveCamera()}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] text-[11px] font-extrabold text-white transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${cameraLoading ? 'animate-spin' : ''}`} />
                            {cameraLoading ? 'Conectando...' : 'Reintentar cámara trasera'}
                          </button>
                          {typeof window !== 'undefined' && window.self !== window.top && (
                            <a
                              href={window.location.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-extrabold text-[#00E5F5] transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Abrir visor en pestaña nueva
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Silueta translúcida de guía correspondiente a la foto actual */}
                  {hasCameraGuide && showGuideOverlay && visorIssue === null && (
                    <CameraSilhouetteOverlay type={silhouette} />
                  )}

                  {/* Esquinas de encuadre del visor */}
                  <div className="pointer-events-none absolute inset-3.5 z-20">
                    <span className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#00D4E4]/80 rounded-tl-md" />
                    <span className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#00D4E4]/80 rounded-tr-md" />
                    <span className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#00D4E4]/80 rounded-bl-md" />
                    <span className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#00D4E4]/80 rounded-br-md" />
                  </div>

                  {/* Etiqueta flotante sutil de referencia */}
                  {hasCameraGuide && showGuideOverlay && visorIssue === null && (
                    <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 z-20">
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
                    disabled={!videoReady || visorIssue !== null}
                    aria-label="Hacer fotografía con cámara trasera"
                    className="w-16 h-16 rounded-full bg-white p-1.5 shadow-[0_0_0_3px_rgba(0,181,194,0.85)] active:scale-95 transition-transform cursor-pointer disabled:opacity-45"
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
