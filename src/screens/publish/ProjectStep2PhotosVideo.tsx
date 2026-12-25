import React, { useRef, useState } from 'react';
import { Camera, Info, PlayCircle, Shield, Trash2 } from 'lucide-react';
import { PublishDraft, UploadedPhoto } from '../../types';
import { CamaroSilhouette } from '../../components/publish/CamaroSilhouettes';
import { compressImageFile } from '../../utils/imageCompressor';

function extractYoutubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

interface ProjectStep2PhotosVideoProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

const MAX_PROJECT_PHOTOS = 10;

const PROJECT_TAGS = [
  'Estado general',
  'Carrocería',
  'Interior',
  'Motor',
  'Piezas desmontadas',
  'Daños',
  'Componentes incluidos',
  'Otros detalles',
];

export const ProjectStep2PhotosVideo: React.FC<ProjectStep2PhotosVideoProps> = ({
  draft,
  onUpdate,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const handleAddFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_PROJECT_PHOTOS - draft.projectPhotos.length;
    const toProcess = files.slice(0, Math.max(0, remainingSlots));
    if (toProcess.length === 0) return;

    setIsCompressing(true);
    try {
      const processed = await Promise.all(
        toProcess.map(async (file, idx): Promise<UploadedPhoto | null> => {
          try {
            const compressed = await compressImageFile(file, {
              maxDimension: 1280,
              targetMaxBytes: 145 * 1024,
              initialQuality: 0.82,
            });
            return {
              id: `prj-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              dataUrl: compressed.dataUrl,
              fileName: compressed.fileName,
              maskPlate: true,
              tag: 'Estado general',
            };
          } catch {
            return null;
          }
        })
      );

      const validPhotos = processed.filter((p): p is UploadedPhoto => p !== null);
      if (validPhotos.length > 0) {
        onUpdate({
          projectPhotos: [...draft.projectPhotos, ...validPhotos].slice(
            0,
            MAX_PROJECT_PHOTOS
          ),
        });
      }
    } finally {
      setIsCompressing(false);
    }
  };

  const updatePhoto = (id: string, patch: Partial<UploadedPhoto>) => {
    onUpdate({
      projectPhotos: draft.projectPhotos.map((p) =>
        p.id === id ? { ...p, ...patch } : p
      ),
    });
  };

  const removePhoto = (id: string) => {
    onUpdate({
      projectPhotos: draft.projectPhotos.filter((p) => p.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#111315]">
              Fotografías libres del proyecto (máximo {MAX_PROJECT_PHOTOS})
            </h3>
            <p className="text-xs text-[#606A73] mt-0.5">
              No exigimos vehículo completo, cuatro ruedas, interior ni motor instalado. Muestra el estado real y las piezas incluidas.
            </p>
          </div>
          <span className="text-xs font-extrabold text-[#009AA6] tabular-nums">
            {draft.projectPhotos.length} / {MAX_PROJECT_PHOTOS} subidas
          </span>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleAddFiles}
          className="hidden"
        />

        {draft.projectPhotos.length < MAX_PROJECT_PHOTOS && (
          <button
            type="button"
            disabled={isCompressing}
            onClick={() => inputRef.current?.click()}
            className="w-full rounded-[16px] border-2 border-dashed border-[#00B5C2]/55 bg-[#D8F5F7]/25 hover:bg-[#D8F5F7]/45 p-5 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <CamaroSilhouette type="project_free" className="w-24 h-12" />
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00B5C2] text-white font-extrabold text-xs">
              <Camera className="w-4 h-4" />
              {isCompressing
                ? 'Optimizando fotografías...'
                : '+ Añadir fotografía del proyecto'}
            </span>
            <span className="text-[11px] text-[#5B636B]">
              La primera fotografía se usará como portada del anuncio.
            </span>
          </button>
        )}

        {draft.projectPhotos.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {draft.projectPhotos.map((photo, index) => (
              <div
                key={photo.id}
                className="rounded-2xl border border-black/[0.08] bg-[#FAFBFD] p-2.5 space-y-2"
              >
                <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#111315]">
                  <img
                    src={photo.dataUrl}
                    alt={`Proyecto foto ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#00B5C2] text-white text-[10px] font-extrabold">
                      Portada
                    </span>
                  )}
                  {photo.maskPlate && (
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-[#0B0C0E]/90 border border-[#00C2D1] px-2 py-0.5 rounded-[4px]">
                      <span className="font-logo italic font-black text-[8px] text-white">
                        SHIT<span className="text-[#00C2D1]">BID</span> AUTOSUBASTAS
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={photo.tag ?? 'Estado general'}
                    onChange={(e) => updatePhoto(photo.id, { tag: e.target.value })}
                    className="flex-1 h-8 px-2 rounded-lg bg-white border border-black/10 text-xs font-bold text-[#111315]"
                  >
                    {PROJECT_TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updatePhoto(photo.id, { maskPlate: !photo.maskPlate })
                    }
                    className={`px-2 h-8 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      photo.maskPlate
                        ? 'bg-[#D8F5F7] text-[#008C96]'
                        : 'bg-[#EEF2F5] text-[#5B636B]'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    Placa
                  </button>
                  <button
                    type="button"
                    onClick={() => removePhoto(photo.id)}
                    aria-label="Eliminar fotografía"
                    className="w-8 h-8 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Vídeo opcional integrado en Fotografías y vídeo del vehículo */}
      <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-3">
        <div className="flex items-start gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#D8F5F7] text-[#009AA6] flex items-center justify-center shrink-0">
            <PlayCircle className="w-5 h-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[#111315]">
              Vídeo del vehículo (opcional)
            </h3>
            <p className="text-xs text-[#606A73] mt-0.5 leading-relaxed">
              Añade un vídeo de YouTube para mostrar el arranque en frío, el funcionamiento del motor, el ralentí, el sonido o un recorrido exterior del vehículo.
            </p>
          </div>
        </div>

        <input
          type="url"
          value={draft.youtubeUrl}
          onChange={(e) => onUpdate({ youtubeUrl: e.target.value })}
          placeholder="https://www.youtube.com/watch?v=..."
          className="w-full h-11 px-3.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
        />

        {(() => {
          const trimmedUrl = draft.youtubeUrl.trim();
          if (!trimmedUrl) return null;
          const ytId = extractYoutubeVideoId(trimmedUrl);
          if (ytId) {
            return (
              <div className="rounded-2xl overflow-hidden bg-[#0B0C0E] border border-black/15 shadow-sm">
                <div className="relative aspect-video bg-[#111315]">
                  <img
                    src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                    alt="Previsualización del vídeo de YouTube"
                    className="w-full h-full object-cover opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-center justify-center">
                    <span className="w-14 h-14 rounded-full bg-[#00B5C2] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(0,181,194,0.45)]">
                      <PlayCircle className="w-8 h-8" strokeWidth={2.2} />
                    </span>
                  </div>
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#0B0C0E]/85 text-[#00C2D1] text-[10px] font-extrabold uppercase tracking-wider">
                    Previsualización YouTube
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-white">
                  <p className="text-xs text-white/85 truncate">{trimmedUrl}</p>
                  <span className="text-[10.5px] font-extrabold text-[#00C2D1] shrink-0">
                    Vídeo listo
                  </span>
                </div>
              </div>
            );
          }
          return (
            <div className="rounded-xl bg-[#111315] text-white p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#00C2D1]">
                  Enlace de vídeo guardado
                </p>
                <p className="text-xs text-white/80 truncate mt-0.5">{trimmedUrl}</p>
              </div>
              <PlayCircle className="w-7 h-7 text-[#00C2D1] shrink-0" />
            </div>
          );
        })()}

        <div className="rounded-xl bg-[#F4FBFD] border border-[#00B5C2]/30 px-3 py-2 flex items-start gap-2">
          <Info className="w-4 h-4 text-[#009AA6] shrink-0 mt-0.5" strokeWidth={2.3} />
          <p className="text-[11px] font-semibold text-[#334155] leading-snug">
            <strong className="text-[#111315]">Material complementario:</strong> el vídeo nunca sustituye a las fotografías obligatorias del anuncio.
          </p>
        </div>
      </div>
    </div>
  );
};
