import React from 'react';
import { ProjectStateData, PublishDraft } from '../../types';
import { FieldLabel, OptionGrid } from '../../components/publish/FormControls';

interface ProjectStep3StateProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

const YES_NO_UNKNOWN = [
  { value: 'si', label: 'Sí' },
  { value: 'no', label: 'No' },
  { value: 'parcialmente', label: 'Parcialmente' },
  { value: 'desconocido', label: 'Desconocido' },
];

const SIMPLE_YES_NO_UNKNOWN = [
  { value: 'si', label: 'Sí' },
  { value: 'no', label: 'No' },
  { value: 'desconocido', label: 'Desconocido' },
];

export const ProjectStep3State: React.FC<ProjectStep3StateProps> = ({
  draft,
  onUpdate,
}) => {
  const ps = draft.projectState;
  const updatePs = (patch: Partial<ProjectStateData>) =>
    onUpdate({
      projectState: {
        ...ps,
        ...patch,
      },
    });

  return (
    <div className="bg-white rounded-[18px] p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-[#111315]">
          Estado actual del proyecto
        </h3>
        <p className="text-xs text-[#606A73] mt-0.5">
          Preguntas adaptadas a proyectos de restauración, modificación o reconstrucción. «Desconocido» es siempre una respuesta válida.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <OptionGrid
          label="¿Está completo?"
          required
          value={ps.isComplete}
          onChange={(v) => updatePs({ isComplete: v })}
          columns={2}
          options={YES_NO_UNKNOWN}
        />
        <OptionGrid
          label="¿Está desmontado?"
          required
          value={ps.isDisassembled}
          onChange={(v) => updatePs({ isDisassembled: v })}
          columns={2}
          options={YES_NO_UNKNOWN}
        />
        <OptionGrid
          label="¿Está en restauración?"
          required
          value={ps.inRestoration}
          onChange={(v) => updatePs({ inRestoration: v })}
          columns={3}
          options={SIMPLE_YES_NO_UNKNOWN}
        />
        <OptionGrid
          label="¿Está modificado?"
          required
          value={ps.isModified}
          onChange={(v) => updatePs({ isModified: v })}
          columns={3}
          options={SIMPLE_YES_NO_UNKNOWN}
        />
        <OptionGrid
          label="¿Está averiado?"
          required
          value={ps.isBroken}
          onChange={(v) => updatePs({ isBroken: v })}
          columns={3}
          options={SIMPLE_YES_NO_UNKNOWN}
        />
        <OptionGrid
          label="¿Arranca?"
          required
          value={ps.starts}
          onChange={(v) => updatePs({ starts: v })}
          columns={3}
          options={SIMPLE_YES_NO_UNKNOWN}
        />
      </div>

      <OptionGrid
        label="¿Se puede mover por sus propios medios?"
        required
        value={ps.movesByItself}
        onChange={(v) => updatePs({ movesByItself: v })}
        columns={3}
        options={[
          { value: 'si', label: 'Sí, se mueve solo' },
          { value: 'no', label: 'No (requiere grúa / remolque)' },
          { value: 'desconocido', label: 'Desconocido' },
        ]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-black/[0.05]">
        <div>
          <FieldLabel label="¿Qué trabajos se han realizado?" />
          <textarea
            rows={3}
            value={ps.completedWorks}
            onChange={(e) => updatePs({ completedWorks: e.target.value })}
            placeholder="Ej. Chapa saneada, imprimación epoxi, motor rectificado..."
            className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
          />
        </div>
        <div>
          <FieldLabel label="¿Qué trabajos quedan pendientes?" />
          <textarea
            rows={3}
            value={ps.pendingWorks}
            onChange={(e) => updatePs({ pendingWorks: e.target.value })}
            placeholder="Ej. Pintura final, cableado eléctrico, montaje de interior..."
            className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
          />
        </div>
        <div>
          <FieldLabel label="¿Qué piezas faltan?" />
          <textarea
            rows={3}
            value={ps.missingParts}
            onChange={(e) => updatePs({ missingParts: e.target.value })}
            placeholder="Ej. Paragolpes delantero, faros, asiento trasero..."
            className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
          />
        </div>
        <div>
          <FieldLabel label="¿Qué piezas se entregan con el vehículo?" />
          <textarea
            rows={3}
            value={ps.includedParts}
            onChange={(e) => updatePs({ includedParts: e.target.value })}
            placeholder="Ej. Cajas con molduras originales, juego de juntas, llantas extra..."
            className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
          />
        </div>
      </div>

      <div>
        <FieldLabel label="Observaciones libres sobre el proyecto" />
        <textarea
          rows={2}
          value={ps.notes}
          onChange={(e) => updatePs({ notes: e.target.value })}
          placeholder="Cualquier información relevante sobre transporte, almacenamiento o historia..."
          className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
        />
      </div>
    </div>
  );
};
