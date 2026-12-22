import React, { useState } from 'react';
import { PublishDraft, UploadedPhoto, WheelSpec } from '../../types';
import { AccordionSection } from '../../components/publish/AccordionSection';
import { PhotoUploadBox } from '../../components/publish/PhotoUploadBox';
import { SilhouetteType } from '../../components/publish/CamaroSilhouettes';
import {
  FieldLabel,
  MultiSelectGrid,
  OptionGrid,
} from '../../components/publish/FormControls';

interface Step2ExteriorWheelsProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

const EXTERIOR_SLOTS: {
  key: string;
  title: string;
  description: string;
  silhouette: SilhouetteType;
  required?: boolean;
}[] = [
  {
    key: 'three_quarter_front',
    title: 'Tres cuartos delantero (Portada)',
    description: 'Vista diagonal delantera y lateral recomendada para portada.',
    silhouette: 'camaro_34_front',
    required: true,
  },
  {
    key: 'front',
    title: 'Delantero',
    description: 'Frontal completo del vehículo con buena luz natural.',
    silhouette: 'camaro_front',
  },
  {
    key: 'rear',
    title: 'Trasero',
    description: 'Parte trasera completa, pilotos y paragolpes.',
    silhouette: 'camaro_rear',
  },
  {
    key: 'left_side',
    title: 'Lateral izquierdo',
    description: 'Perfil completo del lado izquierdo.',
    silhouette: 'camaro_left',
  },
  {
    key: 'right_side',
    title: 'Lateral derecho',
    description: 'Perfil completo del lado derecho.',
    silhouette: 'camaro_right',
  },
  {
    key: 'three_quarter_rear',
    title: 'Tres cuartos trasero',
    description: 'Diagonal trasera mostrando lateral y zaga.',
    silhouette: 'camaro_34_rear',
  },
  {
    key: 'other_detail',
    title: 'Otros detalles relevantes',
    description: 'Techo, bajos, distintivos o extras exteriores.',
    silhouette: 'camaro_detail',
  },
];

const WHEEL_LIST: {
  key: 'front_left' | 'front_right' | 'rear_left' | 'rear_right';
  label: string;
}[] = [
  { key: 'front_left', label: 'Delantera izquierda' },
  { key: 'front_right', label: 'Delantera derecha' },
  { key: 'rear_left', label: 'Trasera izquierda' },
  { key: 'rear_right', label: 'Trasera derecha' },
];

const TREAD_DEPTH_OPTIONS = [
  '0–3 mm: desgaste elevado / final de vida',
  '3–5 mm: desgaste medio',
  '5–7 mm: buen nivel de dibujo',
  'Desconocido',
];

const DAMAGE_SLOTS: {
  key: string;
  title: string;
  description: string;
  silhouette: SilhouetteType;
}[] = [
  {
    key: 'damage_1',
    title: 'Detalle de daño 1',
    description: 'Arañazos, rozaduras o marcas superficiales.',
    silhouette: 'damage_scratch',
  },
  {
    key: 'damage_2',
    title: 'Detalle de daño 2',
    description: 'Abolladuras o golpes en puertas y aletas.',
    silhouette: 'damage_dent',
  },
  {
    key: 'damage_3',
    title: 'Detalle de daño 3',
    description: 'Óxido, ampollas o corrosión en chapa y bajos.',
    silhouette: 'damage_rust',
  },
  {
    key: 'damage_4',
    title: 'Detalle de daño 4',
    description: 'Pintura pelada, barniz saltado o quemado por el sol.',
    silhouette: 'damage_paint',
  },
  {
    key: 'damage_5',
    title: 'Detalle de daño 5',
    description: 'Impactos, chinazos o grietas en parabrisas y lunas.',
    silhouette: 'damage_glass',
  },
  {
    key: 'damage_6',
    title: 'Detalle de daño 6',
    description: 'Paragolpes, ópticas, molduras o desperfectos adicionales.',
    silhouette: 'damage_bumper',
  },
];

export const Step2ExteriorWheels: React.FC<Step2ExteriorWheelsProps> = ({
  draft,
  onUpdate,
}) => {
  const [openExt, setOpenExt] = useState(true);
  const [openWheels, setOpenWheels] = useState(true);
  const [openDamages, setOpenDamages] = useState(false);

  const setExteriorPhoto = (slotKey: string, photo: UploadedPhoto | null) => {
    onUpdate({
      exteriorPhotos: {
        ...draft.exteriorPhotos,
        [slotKey]: photo,
      },
    });
  };

  const updateWheel = (
    wheelKey: keyof PublishDraft['wheels'],
    patch: Partial<WheelSpec>
  ) => {
    onUpdate({
      wheels: {
        ...draft.wheels,
        [wheelKey]: {
          ...draft.wheels[wheelKey],
          ...patch,
        },
      },
    });
  };

  const uploadedExteriorCount = EXTERIOR_SLOTS.filter(
    (s) => !!draft.exteriorPhotos[s.key]
  ).length;
  const uploadedWheelsCount = WHEEL_LIST.filter(
    (w) => !!draft.wheels[w.key].photo
  ).length;
  const uploadedDamageCount = DAMAGE_SLOTS.filter(
    (s) => !!draft.exteriorPhotos[s.key]
  ).length;

  return (
    <div className="space-y-3">
      {/* Nota de transparencia y ocultación de matrículas */}
      <div className="rounded-xl bg-[#D8F5F7]/70 border border-[#00B5C2]/30 p-3 text-xs text-[#111315] leading-relaxed">
        <strong>Fotografías reales del vendedor:</strong> No necesitas fotos profesionales. Al subir cada foto exterior puedes activar la <strong>placa simulada de SHITBID AUTOSUBASTAS</strong> sobre la matrícula sin alterar el resto de la imagen.
      </div>

      {/* 1. Exterior */}
      <AccordionSection
        title="Exterior del vehículo"
        subtitle="Portada preferente 3/4 delantero y vistas completas"
        isOpen={openExt}
        onToggle={() => setOpenExt((v) => !v)}
        completedText={`${uploadedExteriorCount} / ${EXTERIOR_SLOTS.length} subidas`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EXTERIOR_SLOTS.map((slot) => (
            <PhotoUploadBox
              key={slot.key}
              title={slot.title}
              description={slot.description}
              silhouette={slot.silhouette}
              required={slot.required}
              photo={draft.exteriorPhotos[slot.key] ?? null}
              onChange={(ph) => setExteriorPhoto(slot.key, ph)}
            />
          ))}
        </div>
      </AccordionSection>

      {/* 2. Ruedas y neumáticos */}
      <AccordionSection
        title="Las 4 ruedas y rueda de repuesto"
        subtitle="Fotografía y estado individual de cada neumático"
        isOpen={openWheels}
        onToggle={() => setOpenWheels((v) => !v)}
        completedText={`${uploadedWheelsCount} / 4 fotos`}
      >
        <p className="text-[11px] text-[#5B636B] leading-snug bg-[#F5F7F9] rounded-xl p-2.5">
          <strong>Referencia orientativa de dibujo:</strong> 0–3 mm (desgaste elevado / final de vida) · 3–5 mm (desgaste medio) · 5–7 mm (buen nivel). Esta referencia es orientativa y no constituye certificación técnica.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {WHEEL_LIST.map((wheel) => {
            const spec = draft.wheels[wheel.key];
            return (
              <div
                key={wheel.key}
                className="rounded-2xl border border-black/[0.08] bg-[#FAFBFD] p-3 space-y-2.5"
              >
                <PhotoUploadBox
                  title={wheel.label}
                  description="Fotografía de llanta y banda de rodadura"
                  silhouette="wheel"
                  allowPlateMask={false}
                  compact
                  photo={spec.photo}
                  onChange={(ph) => updateWheel(wheel.key, { photo: ph })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <FieldLabel label="Profundidad aprox." required />
                    <select
                      value={spec.treadDepth}
                      onChange={(e) =>
                        updateWheel(wheel.key, { treadDepth: e.target.value })
                      }
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-black/10 text-xs font-semibold text-[#111315]"
                    >
                      <option value="">Selecciona...</option>
                      {TREAD_DEPTH_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <FieldLabel label="Estado / desgaste" />
                    <select
                      value={spec.condition}
                      onChange={(e) =>
                        updateWheel(wheel.key, { condition: e.target.value })
                      }
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-black/10 text-xs font-semibold text-[#111315]"
                    >
                      <option value="">Selecciona...</option>
                      <option value="Muy buen estado">Muy buen estado</option>
                      <option value="Desgaste normal">Desgaste normal</option>
                      <option value="Desgaste irregular">Desgaste irregular</option>
                      <option value="Agrietado / envejecido">Agrietado / envejecido</option>
                      <option value="Para sustituir">Para sustituir</option>
                      <option value="Desconocido">Desconocido</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={spec.damages}
                    onChange={(e) =>
                      updateWheel(wheel.key, { damages: e.target.value })
                    }
                    placeholder="Daños o deformaciones (bordillazos, bultos...)"
                    className="h-9 px-2.5 rounded-lg bg-white border border-black/10 text-xs font-medium"
                  />
                  <input
                    type="text"
                    value={spec.notes}
                    onChange={(e) =>
                      updateWheel(wheel.key, { notes: e.target.value })
                    }
                    placeholder="Observaciones (marca, DOT aprox...)"
                    className="h-9 px-2.5 rounded-lg bg-white border border-black/10 text-xs font-medium"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Rueda de repuesto */}
        <div className="pt-2 border-t border-black/[0.06] space-y-3">
          <OptionGrid
            label="¿Dispone de rueda de repuesto?"
            required
            value={draft.hasSpareWheel}
            onChange={(v) => onUpdate({ hasSpareWheel: v })}
            columns={3}
            options={[
              { value: 'si', label: 'Sí dispone' },
              { value: 'no', label: 'No dispone / kit antipinchazos' },
              { value: 'desconocido', label: 'Desconocido' },
            ]}
          />

          {draft.hasSpareWheel === 'si' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start rounded-2xl border border-black/[0.08] bg-[#FAFBFD] p-3">
              <PhotoUploadBox
                title="Rueda de repuesto"
                description="Fotografía de la rueda de repuesto en su alojamiento"
                silhouette="spare_wheel"
                allowPlateMask={false}
                compact
                photo={draft.wheels.spare.photo}
                onChange={(ph) => updateWheel('spare', { photo: ph })}
              />
              <div className="space-y-2">
                <FieldLabel label="Estado de la rueda de repuesto" />
                <select
                  value={draft.wheels.spare.condition}
                  onChange={(e) =>
                    updateWheel('spare', { condition: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-white border border-black/10 text-xs font-semibold"
                >
                  <option value="">Selecciona...</option>
                  <option value="Sin estrenar / buen estado">Sin estrenar / buen estado</option>
                  <option value="Usada / aceptable">Usada / aceptable</option>
                  <option value="Desgastada o envejecida">Desgastada o envejecida</option>
                  <option value="Tipo galleta">Tipo galleta</option>
                  <option value="Desconocido">Desconocido</option>
                </select>
                <input
                  type="text"
                  value={draft.wheels.spare.notes}
                  onChange={(e) => updateWheel('spare', { notes: e.target.value })}
                  placeholder="Observaciones rueda de repuesto..."
                  className="w-full h-9 px-2.5 rounded-lg bg-white border border-black/10 text-xs font-medium"
                />
              </div>
            </div>
          )}
        </div>
      </AccordionSection>

      {/* 3. Daños exteriores */}
      <AccordionSection
        title="Daños y defectos exteriores"
        subtitle="Muéstralos con claridad: la transparencia genera confianza en las pujas"
        isOpen={openDamages}
        onToggle={() => setOpenDamages((v) => !v)}
        completedText={`${uploadedDamageCount} / ${DAMAGE_SLOTS.length} fotos de daños`}
      >
        <MultiSelectGrid
          label="Señala los defectos exteriores presentes (si los hay)"
          options={[
            'Golpes',
            'Arañazos',
            'Abolladuras',
            'Óxido',
            'Corrosión',
            'Pintura deteriorada',
            'Cristales dañados',
            'Otros defectos',
            'Sin daños relevantes declarados',
          ]}
          selected={draft.exteriorDamageTypes}
          onChange={(next) => onUpdate({ exteriorDamageTypes: next })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DAMAGE_SLOTS.map((slot) => (
            <PhotoUploadBox
              key={slot.key}
              title={slot.title}
              description={slot.description}
              silhouette={slot.silhouette}
              disableCameraGuide
              compact
              photo={draft.exteriorPhotos[slot.key] ?? null}
              onChange={(ph) => setExteriorPhoto(slot.key, ph)}
            />
          ))}
        </div>

        <textarea
          rows={2}
          value={draft.exteriorDamagesNotes}
          onChange={(e) => onUpdate({ exteriorDamagesNotes: e.target.value })}
          placeholder="Describe con claridad los golpes, zonas con óxido, arañazos o defectos de pintura..."
          className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
        />
      </AccordionSection>
    </div>
  );
};
