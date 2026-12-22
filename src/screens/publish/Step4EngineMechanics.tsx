import React from 'react';
import { Edit3 } from 'lucide-react';
import { PublishDraft, UploadedPhoto } from '../../types';
import { PhotoUploadBox } from '../../components/publish/PhotoUploadBox';
import { SilhouetteType } from '../../components/publish/CamaroSilhouettes';
import { FieldLabel } from '../../components/publish/FormControls';

interface Step4EngineMechanicsProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
  onJumpToStep1: () => void;
}

const ENGINE_SLOTS: {
  key: string;
  title: string;
  description: string;
  silhouette: SilhouetteType;
}[] = [
  {
    key: 'engine_bay',
    title: 'Vista general del vano motor',
    description: 'Fotografía clara y completa con el capó abierto.',
    silhouette: 'engine_bay',
  },
  {
    key: 'mechanical_details',
    title: 'Detalles mecánicos importantes',
    description: 'Placas, carburadores, turbo, frenos, suspensión...',
    silhouette: 'mech_details',
  },
  {
    key: 'visible_leaks',
    title: 'Defectos o fugas visibles',
    description: 'Rezumes de aceite, refrigerante o piezas dañadas.',
    silhouette: 'mech_leaks',
  },
  {
    key: 'modified_parts',
    title: 'Elementos modificados',
    description: 'Admisión, escape, barra de torretas u otras mejoras.',
    silhouette: 'mech_parts',
  },
  {
    key: 'disassembled_parts',
    title: 'Componentes desmontados o ausentes',
    description: 'Solo cuando proceda mostrar piezas aparte o faltantes.',
    silhouette: 'mech_parts',
  },
];

export const Step4EngineMechanics: React.FC<Step4EngineMechanicsProps> = ({
  draft,
  onUpdate,
  onJumpToStep1,
}) => {
  const isClassic = draft.category === 'classic';

  const setPhoto = (key: string, photo: UploadedPhoto | null) => {
    onUpdate({
      enginePhotos: {
        ...draft.enginePhotos,
        [key]: photo,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Resumen sin duplicar preguntas del Paso 1 */}
      <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#111315]">
              Resumen mecánico ya declarado en el Paso 1
            </h3>
            <p className="text-[11px] text-[#606A73]">
              No duplicamos preguntas: puedes revisar estos datos o editarlos directamente.
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToStep1}
            className="px-3 h-9 rounded-xl bg-[#D8F5F7] hover:bg-[#C6EFF2] text-[#0B0C0E] font-extrabold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#009AA6]" />
            Editar Paso 1
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#F6F8FA] p-2.5">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase">
              Motorización
            </span>
            <span className="font-extrabold text-[#111315]">
              {draft.engineName || 'Sin indicar'}
            </span>
          </div>
          <div className="rounded-xl bg-[#F6F8FA] p-2.5">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase">
              Código de motor
            </span>
            <span className="font-extrabold text-[#111315]">
              {draft.engineCode || 'Sin indicar'}
            </span>
          </div>
          <div className="rounded-xl bg-[#F6F8FA] p-2.5">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase">
              Cambio / Combustible
            </span>
            <span className="font-extrabold text-[#111315]">
              {draft.transmissionType || '—'} · {draft.fuelType || '—'}
            </span>
          </div>
          <div className="rounded-xl bg-[#F6F8FA] p-2.5">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase">
              Estado motor
            </span>
            <span className="font-extrabold text-[#111315]">
              {draft.engineCurrentState || 'Pendiente'}
            </span>
          </div>
          <div className="rounded-xl bg-[#F6F8FA] p-2.5">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase">
              Distribución
            </span>
            <span className="font-extrabold text-[#111315]">
              {draft.timingBeltChanged || 'Pendiente'}
            </span>
          </div>
          <div className="rounded-xl bg-[#F6F8FA] p-2.5">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase">
              Modificaciones
            </span>
            <span className="font-extrabold text-[#111315]">
              {draft.hasModifications || 'Pendiente'}
            </span>
          </div>
        </div>
      </div>

      {/* Enfoque específico de Clásico */}
      {isClassic && (
        <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-[#00B5C2]/30 space-y-3">
          <h3 className="text-sm font-extrabold text-[#111315]">
            Apartado de Clásico: originalidad y restauraciones
          </h3>
          <div>
            <FieldLabel
              label="Originalidad y estado de conservación"
              helper="Indica si mantiene mecánica original (matching numbers), carburación, piezas de época o cambios."
            />
            <textarea
              rows={2}
              value={draft.classicOriginality}
              onChange={(e) => onUpdate({ classicOriginality: e.target.value })}
              placeholder="Ej. Motor original de fábrica, carburador Weber restaurado, llantas de época..."
              className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
          <div>
            <FieldLabel label="Restauraciones o reparaciones mecánicas importantes" />
            <textarea
              rows={2}
              value={draft.classicRestorationSummary}
              onChange={(e) =>
                onUpdate({ classicRestorationSummary: e.target.value })
              }
              placeholder="Resume restauraciones pasadas, puestas a punto o trabajos pendientes..."
              className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
        </div>
      )}

      {/* Fotografías del vano motor y mecánica */}
      <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#111315]">
            Fotografías del vano motor y mecánica
          </h3>
          <p className="text-xs text-[#606A73] mt-0.5">
            Aporta imágenes claras del compartimento motor, detalles relevantes y cualquier fuga visible.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ENGINE_SLOTS.map((slot) => (
            <PhotoUploadBox
              key={slot.key}
              title={slot.title}
              description={slot.description}
              silhouette={slot.silhouette}
              allowPlateMask={false}
              compact
              photo={draft.enginePhotos[slot.key] ?? null}
              onChange={(ph) => setPhoto(slot.key, ph)}
            />
          ))}
        </div>

        <div className="pt-2">
          <FieldLabel label="Observaciones mecánicas adicionales" />
          <textarea
            rows={2}
            value={draft.engineStepNotes}
            onChange={(e) => onUpdate({ engineStepNotes: e.target.value })}
            placeholder="Cualquier aclaración adicional sobre el motor, arranque en frío, compresión, etc."
            className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
          />
        </div>
      </div>
    </div>
  );
};
