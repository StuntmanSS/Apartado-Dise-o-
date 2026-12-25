import React from 'react';
import { PublishDraft } from '../../types';
import { FieldLabel, OptionGrid } from '../../components/publish/FormControls';

interface CatalogSelectorBlockProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

const UNKNOWN_SENTINEL = 'Desconocido';
const NA_SENTINEL = 'No aplica';

export const CatalogSelectorBlock: React.FC<CatalogSelectorBlockProps> = ({
  draft,
  onUpdate,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. MARCA y 2. MODELO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <FieldLabel label="Marca" required />
          <input
            type="text"
            value={draft.make}
            onChange={(e) =>
              onUpdate({ make: e.target.value, makeIsManual: false })
            }
            placeholder="Ej. SEAT, Volkswagen, BMW, Ford..."
            className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
          />
        </div>

        <div>
          <FieldLabel label="Modelo" required />
          <input
            type="text"
            value={draft.model}
            onChange={(e) =>
              onUpdate({ model: e.target.value, modelIsManual: false })
            }
            placeholder="Ej. 131, Golf, Focus, Megane, Camaro..."
            className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
          />
        </div>
      </div>

      {/* 3. GENERACIÓN y 4. VERSIÓN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <FieldLabel
            label="Generación"
            helper="Puedes marcar «Desc.» o «N/A» si no lo conoces o no aplica."
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.generation}
              onChange={(e) =>
                onUpdate({
                  generation: e.target.value,
                  generationIsManual: false,
                })
              }
              placeholder="Ej. E46, Supermirafiori, Mk4..."
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  generation: UNKNOWN_SENTINEL,
                  generationIsManual: false,
                })
              }
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.generation === UNKNOWN_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              Desc.
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  generation: NA_SENTINEL,
                  generationIsManual: false,
                })
              }
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.generation === NA_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              N/A
            </button>
          </div>
        </div>

        <div>
          <FieldLabel
            label="Versión / acabado"
            helper="Puedes marcar «Desc.» o «N/A» si es estándar o no lo conoces."
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.version}
              onChange={(e) =>
                onUpdate({ version: e.target.value, versionIsManual: false })
              }
              placeholder="Ej. GTI, 1600 TC, Ghia, Limited..."
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  version: UNKNOWN_SENTINEL,
                  versionIsManual: false,
                })
              }
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.version === UNKNOWN_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              Desc.
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  version: NA_SENTINEL,
                  versionIsManual: false,
                })
              }
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.version === NA_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              N/A
            </button>
          </div>
        </div>
      </div>

      {/* 5. MOTORIZACIÓN y CÓDIGO DE MOTOR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <FieldLabel
            label="Motorización"
            required
            helper="Indica el motor del vehículo (o «Sin motor» si es proyecto)."
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.engineName}
              onChange={(e) =>
                onUpdate({ engineName: e.target.value, engineIsManual: false })
              }
              placeholder="Ej. 2.0 16V 150 CV o Sin motor"
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  engineName: UNKNOWN_SENTINEL,
                  engineIsManual: false,
                })
              }
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.engineName === UNKNOWN_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              Desconocido
            </button>
          </div>
        </div>

        <div>
          <FieldLabel
            label="Código de motor"
            helper="Opcional. Pulsa «Desconocido» si no lo conoces."
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.engineCode}
              onChange={(e) => onUpdate({ engineCode: e.target.value })}
              placeholder="Ej. M54B30, EJ205, LS1..."
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() => onUpdate({ engineCode: UNKNOWN_SENTINEL })}
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.engineCode === UNKNOWN_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              Desconocido
            </button>
          </div>
        </div>
      </div>

      {/* Datos técnicos editables (cilindrada, potencia, cambio, combustible) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div>
          <FieldLabel label="Cilindrada (cc)" />
          <input
            type="text"
            value={draft.displacementCc}
            onChange={(e) => onUpdate({ displacementCc: e.target.value })}
            placeholder="Ej. 1995"
            className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-bold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
          />
        </div>
        <div>
          <FieldLabel label="Potencia (CV)" />
          <input
            type="text"
            inputMode="decimal"
            value={draft.powerHp}
            onChange={(e) => {
              const raw = e.target.value;
              const trimmed = raw.trim().replace(',', '.');
              if (!trimmed) {
                onUpdate({ powerHp: '', powerKw: '' });
                return;
              }
              const parsed = Number(trimmed);
              if (!Number.isNaN(parsed) && parsed > 0) {
                onUpdate({
                  powerHp: raw,
                  powerKw: String(Math.round(parsed * 0.73549875)),
                });
              } else {
                onUpdate({ powerHp: raw });
              }
            }}
            placeholder="Ej. 150"
            className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-bold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
          />
        </div>
        <div>
          <FieldLabel label="Potencia (kW)" />
          <input
            type="text"
            inputMode="decimal"
            value={draft.powerKw}
            onChange={(e) => {
              const raw = e.target.value;
              const trimmed = raw.trim().replace(',', '.');
              if (!trimmed) {
                onUpdate({ powerKw: '', powerHp: '' });
                return;
              }
              const parsed = Number(trimmed);
              if (!Number.isNaN(parsed) && parsed > 0) {
                onUpdate({
                  powerKw: raw,
                  powerHp: String(Math.round(parsed / 0.73549875)),
                });
              } else {
                onUpdate({ powerKw: raw });
              }
            }}
            placeholder="Auto desde CV"
            className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-bold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
          />
        </div>
        <div>
          <FieldLabel label="Nº marchas" />
          <input
            type="text"
            value={draft.gearsCount}
            onChange={(e) => onUpdate({ gearsCount: e.target.value })}
            placeholder="Ej. 5, 6, Desc."
            className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-bold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <OptionGrid
          label="Tipo de cambio"
          helper={
            draft.category === 'classic'
              ? 'En vehículos clásicos solo están disponibles Manual y Automático.'
              : 'Adapta automáticamente las preguntas de embrague o caja automática.'
          }
          value={draft.transmissionType}
          onChange={(v) => onUpdate({ transmissionType: v })}
          columns={draft.category === 'classic' ? 2 : 3}
          options={
            draft.category === 'classic'
              ? [
                  { value: 'manual', label: 'Manual' },
                  { value: 'automatic', label: 'Automático' },
                ]
              : [
                  { value: 'manual', label: 'Manual' },
                  { value: 'automatic', label: 'Automático' },
                  { value: 'semi_auto', label: 'Robotizada / DSG' },
                  { value: 'cvt', label: 'CVT' },
                  { value: 'desconocido', label: 'Desconocido' },
                ]
          }
        />

        <OptionGrid
          label="Combustible"
          helper={
            draft.category === 'classic'
              ? 'En vehículos clásicos solo están disponibles Gasolina y Diésel.'
              : undefined
          }
          value={draft.fuelType}
          onChange={(v) => onUpdate({ fuelType: v })}
          columns={draft.category === 'classic' ? 2 : 3}
          options={
            draft.category === 'classic'
              ? [
                  { value: 'gasolina', label: 'Gasolina' },
                  { value: 'diesel', label: 'Diésel' },
                ]
              : [
                  { value: 'gasolina', label: 'Gasolina' },
                  { value: 'diesel', label: 'Diésel' },
                  { value: 'hibrido', label: 'Híbrido / PHEV' },
                  { value: 'electrico', label: 'Eléctrico' },
                  { value: 'glp', label: 'GLP / GNC' },
                  { value: 'desconocido', label: 'Desconocido' },
                ]
          }
        />
      </div>

      {/* Años independientes (NO autorrellenar uno con otro) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-black/[0.05]">
        <div>
          <FieldLabel
            label="Año de fabricación"
            required
            helper="Campo independiente del año de primera matriculación."
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.manufactureYear}
              onChange={(e) => onUpdate({ manufactureYear: e.target.value })}
              placeholder="Ej. 1993"
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() => onUpdate({ manufactureYear: UNKNOWN_SENTINEL })}
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.manufactureYear === UNKNOWN_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              Desconocido
            </button>
          </div>
        </div>

        <div>
          <FieldLabel
            label="Año de primera matriculación"
            required
            helper="En importados, indica su primera matriculación original en el extranjero."
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.firstRegistrationYear}
              onChange={(e) =>
                onUpdate({ firstRegistrationYear: e.target.value })
              }
              placeholder="Ej. 1994"
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() =>
                onUpdate({ firstRegistrationYear: UNKNOWN_SENTINEL })
              }
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.firstRegistrationYear === UNKNOWN_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              Desconocido
            </button>
          </div>
        </div>
      </div>

      {/* Procedencia */}
      <OptionGrid
        label="Procedencia del vehículo"
        required
        helper="«Nacional» significa comercializado originalmente en España, no simplemente matriculado aquí."
        value={draft.origin}
        onChange={(v) => onUpdate({ origin: v })}
        columns={3}
        options={[
          { value: 'nacional', label: 'Nacional (España)' },
          { value: 'importado', label: 'Importado' },
          { value: 'desconocido', label: 'Desconocido' },
        ]}
      />

      {draft.origin === 'importado' && (
        <div>
          <FieldLabel label="País de origen" required />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.originCountry}
              onChange={(e) => onUpdate({ originCountry: e.target.value })}
              placeholder="Ej. Alemania, Estados Unidos, Japón, Italia..."
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() => onUpdate({ originCountry: UNKNOWN_SENTINEL })}
              className={`px-2.5 h-11 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                draft.originCountry === UNKNOWN_SENTINEL
                  ? 'bg-[#D8F5F7] text-[#0B0C0E] border border-[#00B5C2]'
                  : 'bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[#3A434D]'
              }`}
            >
              Desconocido
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
