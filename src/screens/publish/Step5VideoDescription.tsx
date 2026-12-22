import React from 'react';
import { PlayCircle } from 'lucide-react';
import { PublishDraft } from '../../types';
import { FieldLabel } from '../../components/publish/FormControls';

interface Step5VideoDescriptionProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

export const Step5VideoDescription: React.FC<Step5VideoDescriptionProps> = ({
  draft,
  onUpdate,
}) => {
  const hasYoutubeLink =
    draft.youtubeUrl.trim().includes('youtube.com') ||
    draft.youtubeUrl.trim().includes('youtu.be');

  return (
    <div className="space-y-4">
      {/* Vídeo YouTube complementario */}
      <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#D8F5F7] text-[#009AA6] flex items-center justify-center shrink-0">
            <PlayCircle className="w-5 h-5" strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#111315]">
              Vídeo del vehículo (enlace de YouTube · opcional)
            </h3>
            <p className="text-xs text-[#606A73]">
              Complementario a las fotografías: arranque en frío, ralentí o recorrido exterior.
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

        {draft.youtubeUrl.trim() && (
          <div className="rounded-xl bg-[#111315] text-white p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#00C2D1]">
                {hasYoutubeLink
                  ? 'Enlace de YouTube detectado (vista previa simulada)'
                  : 'Enlace de vídeo guardado (simulado)'}
              </p>
              <p className="text-xs text-white/80 truncate mt-0.5">
                {draft.youtubeUrl.trim()}
              </p>
            </div>
            <PlayCircle className="w-7 h-7 text-[#00C2D1] shrink-0" />
          </div>
        )}
      </div>

      {/* Descripción amplia y transparente */}
      <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-4">
        <div>
          <h3 className="text-sm font-extrabold text-[#111315]">
            Descripción completa del vehículo
          </h3>
          <p className="text-xs text-[#606A73] mt-0.5">
            Amplía o explica lo declarado en apartados anteriores con total transparencia.
          </p>
        </div>

        {(draft.hasCurrentFaults === 'si' || draft.hasModifications === 'si') && (
          <div className="rounded-xl bg-[#F5F7F9] p-3 text-xs text-[#3A434D] space-y-1">
            <p className="font-extrabold text-[#111315]">
              Puntos ya declarados que puedes ampliar aquí:
            </p>
            {draft.hasCurrentFaults === 'si' && (
              <p>
                • Averías actuales: {draft.faultAreas.join(', ') || 'Indicadas'} {draft.faultSymptoms ? `— ${draft.faultSymptoms}` : ''}
              </p>
            )}
            {draft.hasModifications === 'si' && (
              <p>
                • Modificaciones: {draft.modificationAreas.join(', ') || 'Declaradas'} ({draft.modificationHomologation || 'homologación pendiente'})
              </p>
            )}
          </div>
        )}

        <div>
          <FieldLabel
            label="Descripción general y estado actual"
            required
            helper="Cuéntale al comprador la historia del vehículo, cómo funciona hoy y qué debe saber."
          />
          <textarea
            rows={4}
            value={draft.descriptionGeneral}
            onChange={(e) => onUpdate({ descriptionGeneral: e.target.value })}
            placeholder="Describe el vehículo, uso reciente, estado general, sensaciones de conducción..."
            className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-medium text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <FieldLabel label="Defectos conocidos" />
            <textarea
              rows={2}
              value={draft.descriptionKnownDefects}
              onChange={(e) => onUpdate({ descriptionKnownDefects: e.target.value })}
              placeholder="Detalla desperfectos estéticos, mecánicos o eléctricos..."
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
          <div>
            <FieldLabel label="Reparaciones realizadas" />
            <textarea
              rows={2}
              value={draft.descriptionRepairs}
              onChange={(e) => onUpdate({ descriptionRepairs: e.target.value })}
              placeholder="Trabajos recientes, facturas o mantenimiento destacado..."
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
          <div>
            <FieldLabel label="Modificaciones y equipamiento adicional" />
            <textarea
              rows={2}
              value={draft.descriptionModifications}
              onChange={(e) => onUpdate({ descriptionModifications: e.target.value })}
              placeholder="Extras, llantas, audio, piezas incluidas..."
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
          <div>
            <FieldLabel label="Circunstancias importantes para el comprador" />
            <textarea
              rows={2}
              value={draft.descriptionBuyerCircumstances}
              onChange={(e) =>
                onUpdate({ descriptionBuyerCircumstances: e.target.value })
              }
              placeholder="Ej. Hay que recogerlo en grúa, se entrega con juego extra de ruedas, transferencia..."
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
        </div>

        <div>
          <FieldLabel label="Observaciones adicionales (opcional)" />
          <textarea
            rows={2}
            value={draft.descriptionAdditionalNotes}
            onChange={(e) => onUpdate({ descriptionAdditionalNotes: e.target.value })}
            placeholder="Cualquier otro dato útil para los pujadores..."
            className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
          />
        </div>
      </div>
    </div>
  );
};
