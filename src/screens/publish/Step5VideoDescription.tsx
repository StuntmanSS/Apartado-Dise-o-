import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { PublishDraft } from '../../types';
import { FieldLabel } from '../../components/publish/FormControls';
import { PricingReserveBlock } from '../../components/publish/PricingReserveBlock';

interface Step5VideoDescriptionProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
  highlightReserveRequired?: boolean;
}

export const Step5VideoDescription: React.FC<Step5VideoDescriptionProps> = ({
  draft,
  onUpdate,
  highlightReserveRequired = false,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. DATOS ECONÓMICOS: Precio orientativo, precio de reserva y modalidad sin reserva */}
      <PricingReserveBlock
        draft={draft}
        onUpdate={onUpdate}
        highlightReserveRequired={highlightReserveRequired}
      />

      {/* 2. DESCRIPCIÓN DEL VEHÍCULO */}
      <div className="bg-white rounded-[18px] p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-4">
        <div>
          <span className="inline-block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#009AA6]">
            Descripción del vehículo
          </span>
          <h3 className="text-sm sm:text-[15px] font-extrabold text-[#111315] mt-0.5">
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

        {/* Apartado destacado: DEFECTOS CONOCIDOS (transparencia SHITBID) */}
        <div className="rounded-2xl bg-[#FFF3E8] border-2 border-[#FF6B00]/80 p-3.5 sm:p-4 space-y-2.5 shadow-[0_4px_14px_rgba(255,107,0,0.12)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" strokeWidth={2.5} />
              </span>
              <div>
                <label className="block text-xs sm:text-[13px] font-extrabold uppercase tracking-wide text-[#9A3412] leading-tight">
                  Defectos conocidos
                </label>
                <p className="text-[11px] font-semibold text-[#7C2D12] leading-snug">
                  Transparencia SHITBID: explica honestamente cualquier fallo, desgaste o desperfecto relevante.
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-white border border-[#FF6B00]/40 text-[10px] font-extrabold uppercase tracking-wide text-[#C2410C]">
              Muy visible para pujadores
            </span>
          </div>

          <textarea
            rows={3}
            value={draft.descriptionKnownDefects}
            onChange={(e) => onUpdate({ descriptionKnownDefects: e.target.value })}
            placeholder="Detalla desperfectos estéticos, mecánicos, eléctricos, testigos encendidos, golpes, óxido o cualquier fallo conocido..."
            className="w-full p-3 rounded-xl bg-white border-2 border-[#FF6B00]/40 text-xs sm:text-[13px] font-medium text-[#111315] focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <FieldLabel label="Mantenimiento y trabajos recientes" />
            <textarea
              rows={2}
              value={draft.descriptionRepairs}
              onChange={(e) => onUpdate({ descriptionRepairs: e.target.value })}
              placeholder="Trabajos recientes, facturas, revisiones o mantenimiento destacado..."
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
