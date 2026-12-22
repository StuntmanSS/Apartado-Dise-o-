import React, { useState } from 'react';
import { InteriorStates, PublishDraft, UploadedPhoto } from '../../types';
import { AccordionSection } from '../../components/publish/AccordionSection';
import { PhotoUploadBox } from '../../components/publish/PhotoUploadBox';
import { SilhouetteType } from '../../components/publish/CamaroSilhouettes';
import { FieldLabel } from '../../components/publish/FormControls';

interface Step3InteriorProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

const INTERIOR_SLOTS: {
  key: string;
  title: string;
  description: string;
  silhouette: SilhouetteType;
}[] = [
  { key: 'dashboard', title: 'Salpicadero completo', description: 'Vista amplia desde plazas delanteras.', silhouette: 'int_dashboard' },
  { key: 'instrument_cluster', title: 'Cuadro de instrumentos', description: 'Preferiblemente con contacto puesto.', silhouette: 'int_cluster' },
  { key: 'front_seats', title: 'Asientos delanteros', description: 'Estado de orejeras, costuras y tapicería.', silhouette: 'int_front_seats' },
  { key: 'rear_seats', title: 'Asientos traseros', description: 'Banqueta y respaldo traseros.', silhouette: 'int_rear_seats' },
  { key: 'door_panels', title: 'Paneles de puertas', description: 'Tapizados, tiradores y mandos.', silhouette: 'int_door_panel' },
  { key: 'center_console', title: 'Consola central', description: 'Palanca, mandos de clima y radio.', silhouette: 'int_console' },
  { key: 'trunk', title: 'Maletero', description: 'Espacio de carga y guarnecidos.', silhouette: 'int_trunk' },
  { key: 'headliner', title: 'Techo interior', description: 'Tapizado del techo y parasoles.', silhouette: 'int_headliner' },
  { key: 'interior_defects', title: 'Defectos / otros detalles', description: 'Descosidos, grietas, plásticos rotos...', silhouette: 'int_defects' },
];

const INTERIOR_CONDITION_OPTIONS: { value: string; label: string }[] = [
  { value: 'muy_bueno', label: 'Muy buen estado' },
  { value: 'bueno', label: 'Buen estado' },
  { value: 'desgaste_normal', label: 'Desgaste normal' },
  { value: 'desgaste_importante', label: 'Desgaste importante' },
  { value: 'danado', label: 'Dañado' },
  { value: 'no_funciona', label: 'No funciona' },
  { value: 'desconocido', label: 'Desconocido' },
];

const INTERIOR_ITEMS: { key: keyof InteriorStates; label: string }[] = [
  { key: 'seats', label: 'Asientos' },
  { key: 'upholstery', label: 'Tapicería' },
  { key: 'steeringWheel', label: 'Volante' },
  { key: 'dashboard', label: 'Salpicadero' },
  { key: 'doorPanels', label: 'Paneles de puertas' },
  { key: 'floorMats', label: 'Alfombrillas' },
  { key: 'headliner', label: 'Techo interior' },
  { key: 'controls', label: 'Mandos y botones' },
  { key: 'equipment', label: 'Equipamiento interior' },
];

export const Step3Interior: React.FC<Step3InteriorProps> = ({
  draft,
  onUpdate,
}) => {
  const [openPhotos, setOpenPhotos] = useState(true);
  const [openStates, setOpenStates] = useState(true);

  const setPhoto = (key: string, photo: UploadedPhoto | null) => {
    onUpdate({
      interiorPhotos: {
        ...draft.interiorPhotos,
        [key]: photo,
      },
    });
  };

  const setStateValue = (key: keyof InteriorStates, value: string) => {
    onUpdate({
      interiorStates: {
        ...draft.interiorStates,
        [key]: value,
      },
    });
  };

  const uploadedCount = INTERIOR_SLOTS.filter((s) => !!draft.interiorPhotos[s.key]).length;
  const missingStates = INTERIOR_ITEMS.filter((i) => !draft.interiorStates[i.key]).length;

  return (
    <div className="space-y-3">
      <AccordionSection
        title="Fotografías del interior y habitáculo"
        subtitle="Salpicadero, cuadro, asientos, puertas, consola, maletero y techo"
        isOpen={openPhotos}
        onToggle={() => setOpenPhotos((v) => !v)}
        completedText={`${uploadedCount} / ${INTERIOR_SLOTS.length} subidas`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {INTERIOR_SLOTS.map((slot) => (
            <PhotoUploadBox
              key={slot.key}
              title={slot.title}
              description={slot.description}
              silhouette={slot.silhouette}
              allowPlateMask={false}
              compact
              photo={draft.interiorPhotos[slot.key] ?? null}
              onChange={(ph) => setPhoto(slot.key, ph)}
            />
          ))}
        </div>
      </AccordionSection>

      <AccordionSection
        title="Estado detallado de elementos interiores"
        subtitle="Describe el estado real; no estás obligado a declarar buen estado"
        isOpen={openStates}
        onToggle={() => setOpenStates((v) => !v)}
        missingCount={missingStates}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {INTERIOR_ITEMS.map((item) => (
            <div key={item.key}>
              <FieldLabel label={item.label} required />
              <select
                value={draft.interiorStates[item.key]}
                onChange={(e) => setStateValue(item.key, e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-bold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
              >
                <option value="">Selecciona estado...</option>
                {INTERIOR_CONDITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <FieldLabel label="Comentarios sobre interior y defectos" />
          <textarea
            rows={3}
            value={draft.interiorNotes}
            onChange={(e) => onUpdate({ interiorNotes: e.target.value })}
            placeholder="Ej. Techo ligeramente descolgado en zona trasera, elevalunas derecho lento, radio original..."
            className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
          />
        </div>
      </AccordionSection>
    </div>
  );
};
