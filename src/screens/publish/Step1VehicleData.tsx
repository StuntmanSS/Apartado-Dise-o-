import React, { useState } from 'react';
import { PublishDraft } from '../../types';
import { FieldEvaluation } from '../../utils/publishScoring';
import {
  formatYearMonth,
  getCurrentYearMonth,
  isItvDateExpired,
} from '../../utils/listingFormatters';
import { AccordionSection } from '../../components/publish/AccordionSection';
import {
  FieldLabel,
  MultiSelectGrid,
  OptionGrid,
  PrivacyDocNotice,
} from '../../components/publish/FormControls';
import { PhotoUploadBox } from '../../components/publish/PhotoUploadBox';
import { CatalogSelectorBlock } from './CatalogSelectorBlock';
import { MaintenanceBlock } from './MaintenanceBlock';

interface Step1VehicleDataProps {
  draft: PublishDraft;
  missingFields: FieldEvaluation[];
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

export const Step1VehicleData: React.FC<Step1VehicleDataProps> = ({
  draft,
  missingFields,
  onUpdate,
}) => {
  const isProject = draft.category === 'project';
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    identificacion: true,
    documentacion: isProject,
    llaves: false,
    itv: false,
    propietarios: false,
    kilometraje: false,
    mantenimiento: false,
    averias: false,
    accidentes: false,
    uso: false,
    configuracion: false,
  });

  const toggle = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const countMissingIn = (sections: string[]) =>
    missingFields.filter((f) => f.step === 1 && sections.includes(f.section)).length;

  return (
    <div className="space-y-3">
      {/* 4.1 & 4.2 Identificación del vehículo */}
      <AccordionSection
        title="1. Identificación del vehículo"
        subtitle="Marca, modelo, generación, versión, motorización, años y procedencia"
        isOpen={!!openSections.identificacion}
        onToggle={() => toggle('identificacion')}
        missingCount={countMissingIn(['Identificación'])}
      >
        <CatalogSelectorBlock draft={draft} onUpdate={onUpdate} />
      </AccordionSection>

      {/* 4.3 Documentación */}
      <AccordionSection
        title="2. Documentación y situación en Tráfico"
        subtitle="Ficha técnica, permiso de circulación, estado administrativo y seguro"
        isOpen={!!openSections.documentacion}
        onToggle={() => toggle('documentacion')}
        missingCount={countMissingIn(['Documentación'])}
      >
        <div className="rounded-xl bg-[#F4F7F9] p-3 text-xs text-[#3A434D] leading-relaxed">
          Puedes publicar vehículos <strong>en cualquier situación documental</strong> (incluso de baja o sin papeles). Los colores de situación documental son informativos y nunca bloquean la publicación.
        </div>

        <PrivacyDocNotice />

        {/* Ficha técnica independiente */}
        <div className="space-y-2.5 pt-1">
          <OptionGrid
            label="Ficha técnica"
            required
            value={draft.fichaTecnica}
            onChange={(v) => onUpdate({ fichaTecnica: v })}
            columns={3}
            options={[
              { value: 'si', label: 'Sí dispone' },
              { value: 'no', label: 'No dispone' },
              { value: 'desconocido', label: 'Desconocido' },
            ]}
          />
          {draft.fichaTecnica === 'si' && (
            <PhotoUploadBox
              title="Fotografía de Ficha técnica (opcional)"
              description="Oculta matrícula, bastidor y datos personales antes de subir."
              silhouette="document"
              allowPlateMask={false}
              compact
              photo={draft.fichaTecnicaPhotos[0] ?? null}
              onChange={(ph) =>
                onUpdate({ fichaTecnicaPhotos: ph ? [ph] : [] })
              }
            />
          )}
        </div>

        {/* Permiso de circulación independiente */}
        <div className="space-y-2.5 pt-2 border-t border-black/[0.05]">
          <OptionGrid
            label="Permiso de circulación"
            required
            value={draft.permisoCirculacion}
            onChange={(v) => onUpdate({ permisoCirculacion: v })}
            columns={3}
            options={[
              { value: 'si', label: 'Sí dispone' },
              { value: 'no', label: 'No dispone' },
              { value: 'desconocido', label: 'Desconocido' },
            ]}
          />
          {draft.permisoCirculacion === 'si' && (
            <PhotoUploadBox
              title="Fotografía de Permiso de circulación (opcional)"
              description="Oculta nombre, apellidos, domicilio, matrícula y bastidor."
              silhouette="document"
              allowPlateMask={false}
              compact
              photo={draft.permisoCirculacionPhotos[0] ?? null}
              onChange={(ph) =>
                onUpdate({ permisoCirculacionPhotos: ph ? [ph] : [] })
              }
            />
          )}
        </div>

        <OptionGrid
          label="Situación administrativa en Tráfico"
          required
          value={draft.trafficStatus}
          onChange={(v) => onUpdate({ trafficStatus: v })}
          columns={2}
          options={[
            { value: 'alta', label: 'Alta' },
            { value: 'baja_temporal', label: 'Baja temporal' },
            { value: 'baja_definitiva', label: 'Baja definitiva' },
            { value: 'desconocida', label: 'Desconocida' },
          ]}
        />

        {(draft.trafficStatus === 'baja_temporal' ||
          draft.trafficStatus === 'baja_definitiva') && (
          <div>
            <FieldLabel label="Observaciones sobre la baja / rehabilitación" />
            <textarea
              rows={2}
              value={draft.trafficNotes}
              onChange={(e) => onUpdate({ trafficNotes: e.target.value })}
              placeholder="Ej. Baja temporal desde 2021, rehabilitable o para piezas..."
              className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
        )}

        {draft.category === 'used' && (
          <div className="space-y-2 pt-2 border-t border-black/[0.05]">
            <FieldLabel
              label="Etiqueta ambiental (DGT)"
              required
              helper="Distintivo medioambiental de la DGT correspondiente al vehículo."
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                {
                  value: 'cero',
                  label: '0 Emisiones',
                  sub: 'Eléctrico / PHEV',
                  badgeBg: 'bg-[#1D70B8] text-white',
                  code: '0',
                },
                {
                  value: 'eco',
                  label: 'ECO',
                  sub: 'Híbrido / GLP',
                  badgeBg:
                    'bg-gradient-to-r from-[#16A34A] via-[#16A34A] to-[#1D70B8] text-white',
                  code: 'ECO',
                },
                {
                  value: 'c',
                  label: 'Etiqueta C',
                  sub: 'Verde',
                  badgeBg: 'bg-[#16A34A] text-white',
                  code: 'C',
                },
                {
                  value: 'b',
                  label: 'Etiqueta B',
                  sub: 'Amarilla',
                  badgeBg: 'bg-[#FACC15] text-[#111315]',
                  code: 'B',
                },
                {
                  value: 'sin_etiqueta',
                  label: 'Sin etiqueta',
                  sub: 'Sin distintivo DGT',
                  badgeBg: 'bg-[#CBD5E1] text-[#334155]',
                  code: '—',
                },
                {
                  value: 'desconocido',
                  label: 'Desconocido',
                  sub: 'No lo sé',
                  badgeBg: 'bg-[#E2E8F0] text-[#475569]',
                  code: '?',
                },
              ].map((item) => {
                const selected = draft.environmentalLabel === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      onUpdate({ environmentalLabel: item.value })
                    }
                    aria-pressed={selected}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#D8F5F7]/75 border-[#00B5C2] ring-1 ring-[#00B5C2]/40'
                        : 'bg-[#F6F8FA] border-black/[0.08] hover:bg-[#EDF2F5]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-black text-[11px] shadow-2xs ${item.badgeBg}`}
                    >
                      {item.code}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-extrabold text-[#111315] leading-tight truncate">
                        {item.label}
                      </span>
                      <span className="block text-[10px] font-semibold text-[#5B636B] leading-tight mt-0.5 truncate">
                        {item.sub}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <OptionGrid
          label="Seguro del vehículo"
          required
          helper="No pedimos compañía, vencimiento ni documentación del seguro."
          value={draft.insuranceStatus}
          onChange={(v) => onUpdate({ insuranceStatus: v })}
          columns={3}
          options={[
            { value: 'si', label: 'Sí, en vigor' },
            { value: 'no', label: 'No tiene en vigor' },
            { value: 'desconocido', label: 'Desconocido' },
          ]}
        />

        {isProject && (
          <div>
            <FieldLabel label="Observaciones adicionales sobre datos y documentación" />
            <textarea
              rows={3}
              value={draft.documentationNotes}
              onChange={(e) => onUpdate({ documentationNotes: e.target.value })}
              placeholder="Indica cualquier detalle sobre papeles faltantes, rehabilitación histórica, baja o procedencia..."
              className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
        )}
      </AccordionSection>

      {/* En PROYECTO el Paso 1 termina en Datos y documentación */}
      {!isProject && (
        <>
          {/* 4.4 Llaves y equipamiento */}
          <AccordionSection
            title="3. Llaves y equipamiento de acceso"
            subtitle="Llaves, mando a distancia, cierre centralizado y alarma"
            isOpen={!!openSections.llaves}
            onToggle={() => toggle('llaves')}
            missingCount={countMissingIn(['Llaves y equipamiento'])}
          >
            <OptionGrid
              label="Número total de llaves"
              required
              value={draft.totalKeys}
              onChange={(v) => onUpdate({ totalKeys: v })}
              columns={4}
              options={[
                { value: 'ninguna', label: 'Ninguna' },
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3_o_mas', label: '3 o más' },
              ]}
            />
            <OptionGrid
              label="Número de llaves con mando"
              required
              value={draft.remoteKeys}
              onChange={(v) => onUpdate({ remoteKeys: v })}
              columns={4}
              options={[
                { value: 'ninguna', label: 'Ninguna' },
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3_o_mas', label: '3 o más' },
              ]}
            />
            <OptionGrid
              label="Cierre centralizado"
              required
              value={draft.centralLocking}
              onChange={(v) => onUpdate({ centralLocking: v })}
              columns={3}
              options={[
                { value: 'funciona', label: 'Funciona' },
                { value: 'no_funciona', label: 'No funciona' },
                { value: 'parcialmente', label: 'Funciona parcialmente' },
                { value: 'no_dispone', label: 'No dispone' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            <OptionGrid
              label="Alarma antirrobo"
              required
              value={draft.alarm}
              onChange={(v) => onUpdate({ alarm: v })}
              columns={2}
              options={[
                { value: 'si_funciona', label: 'Sí, funciona' },
                { value: 'si_no_funciona', label: 'Sí, pero no funciona' },
                { value: 'no_dispone', label: 'No dispone de alarma' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </AccordionSection>

          {/* 4.5 ITV */}
          <AccordionSection
            title="4. ITV"
            subtitle="Estado, vencimiento y hoja de inspección (no bloquea si está caducada)"
            isOpen={!!openSections.itv}
            onToggle={() => toggle('itv')}
            missingCount={countMissingIn(['ITV'])}
          >
            <OptionGrid
              label="Estado de la ITV"
              required
              value={draft.itvStatus}
              onChange={(v) => onUpdate({ itvStatus: v })}
              columns={3}
              options={[
                { value: 'en_vigor', label: 'En vigor' },
                { value: 'caducada', label: 'Caducada' },
                { value: 'nunca', label: 'Nunca ha tenido ITV' },
                { value: 'exento', label: 'Exento / no aplicable' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            {draft.itvStatus === 'en_vigor' && (
              <div className="space-y-2">
                <FieldLabel label="Fecha de vencimiento ITV (opcional)" />
                <input
                  type="month"
                  min={getCurrentYearMonth()}
                  value={draft.itvExpiryDate}
                  onChange={(e) => onUpdate({ itvExpiryDate: e.target.value })}
                  className="w-full sm:w-56 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold"
                />
                {isItvDateExpired(draft.itvExpiryDate) && (
                  <div className="rounded-xl bg-[#FFF7ED] border border-[#FDBA74] px-3 py-2.5 text-xs text-[#9A3412] flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold leading-snug">
                      La fecha elegida ({formatYearMonth(draft.itvExpiryDate)}) ya ha vencido según el calendario actual y se mostrará como <strong>Caducada</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdate({ itvStatus: 'caducada' })}
                      className="px-2.5 py-1 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-extrabold cursor-pointer shrink-0"
                    >
                      Cambiar a caducada
                    </button>
                  </div>
                )}
              </div>
            )}
            <OptionGrid
              label="¿Quieres adjuntar la hoja de inspección ITV?"
              required
              value={draft.itvAttachSheet}
              onChange={(v) => onUpdate({ itvAttachSheet: v })}
              columns={2}
              options={[
                { value: 'si', label: 'Sí' },
                { value: 'no', label: 'No' },
              ]}
            />
            {draft.itvAttachSheet === 'si' && (
              <div className="space-y-2.5">
                <PrivacyDocNotice compact />
                <PhotoUploadBox
                  title="Hoja de inspección ITV"
                  description="Oculta matrícula, bastidor y datos personales."
                  silhouette="document"
                  allowPlateMask={false}
                  compact
                  photo={draft.itvSheetPhotos[0] ?? null}
                  onChange={(ph) => onUpdate({ itvSheetPhotos: ph ? [ph] : [] })}
                />
              </div>
            )}
            <textarea
              rows={2}
              value={draft.itvNotes}
              onChange={(e) => onUpdate({ itvNotes: e.target.value })}
              placeholder="Observaciones opcionales sobre la ITV (fallos leves, historial...)"
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </AccordionSection>

          {/* 4.6 Propietarios anteriores */}
          <AccordionSection
            title="5. Propietarios anteriores"
            subtitle="Número de propietarios previos (independiente del titular registral)"
            isOpen={!!openSections.propietarios}
            onToggle={() => toggle('propietarios')}
            missingCount={countMissingIn(['Propietarios anteriores'])}
          >
            <OptionGrid
              label="¿Cuántos propietarios ha tenido el vehículo antes de ti?"
              required
              helper="Quien publica no tiene por qué ser el titular registral si tiene legitimidad para ofrecerlo."
              value={draft.previousOwners}
              onChange={(v) => onUpdate({ previousOwners: v })}
              columns={4}
              options={[
                { value: '0', label: 'Ninguno (1º prop.)' },
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
                { value: '4', label: '4' },
                { value: '5_o_mas', label: '5 o más' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            <textarea
              rows={2}
              value={draft.previousOwnersNotes}
              onChange={(e) => onUpdate({ previousOwnersNotes: e.target.value })}
              placeholder="Observaciones opcionales (ej. mismo propietario familiar, importado por segundo dueño...)"
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </AccordionSection>

          {/* 4.7 Kilometraje */}
          <AccordionSection
            title="6. Kilometraje"
            subtitle="Kilómetros y naturaleza del dato (sin requerir acreditación documental)"
            isOpen={!!openSections.kilometraje}
            onToggle={() => toggle('kilometraje')}
            missingCount={countMissingIn(['Kilometraje'])}
          >
            <OptionGrid
              label="Tipo de kilometraje"
              required
              value={draft.mileageType}
              onChange={(v) => onUpdate({ mileageType: v })}
              columns={2}
              options={[
                { value: 'real_conocido', label: 'Real conocido' },
                { value: 'indicado_sin_verificar', label: 'Indicado en cuadro, sin verificar' },
                { value: 'aproximado', label: 'Aproximado' },
                { value: 'desconocido', label: 'Desconocido' },
                { value: 'cuadro_sustituido', label: 'Cuadro sustituido / alterado' },
              ]}
            />
            {draft.mileageType !== 'desconocido' && (
              <div>
                <FieldLabel label="Kilómetros (km)" required />
                <input
                  type="number"
                  min={0}
                  value={draft.mileageKm}
                  onChange={(e) => onUpdate({ mileageKm: e.target.value })}
                  placeholder="Ej. 164500"
                  className="w-full sm:w-64 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-bold text-[#111315] tabular-nums"
                />
              </div>
            )}
          </AccordionSection>

          {/* 4.8 Historial y mantenimiento */}
          <AccordionSection
            title="7. Historial y mantenimiento"
            subtitle={
              draft.category === 'classic'
                ? 'Versión simplificada para clásicos: evidencias, distribución, restauraciones y motor'
                : 'Libro, distribución, transmisión, turbo, frenos, refrigeración, electricidad y más'
            }
            isOpen={!!openSections.mantenimiento}
            onToggle={() => toggle('mantenimiento')}
            missingCount={countMissingIn([
              'Historial y mantenimiento',
              'Embrague',
              'Caja automática',
              'Sobrealimentación',
              'Frenos',
              'Refrigeración',
              'Electricidad',
              'Dirección y suspensión',
              'Escape y emisiones',
              'Neumáticos y alineación',
              'Climatización',
              'Modificaciones',
              'Motor',
              'Alimentación',
              'Sistema de arranque',
              'Transmisión y diferencial',
            ])}
          >
            <MaintenanceBlock draft={draft} onUpdate={onUpdate} />
          </AccordionSection>

          {/* 4.9 Averías y problemas actuales */}
          <AccordionSection
            title="8. Averías y problemas actuales"
            subtitle="Declarar un defecto nunca reduce tu puntuación de completitud"
            isOpen={!!openSections.averias}
            onToggle={() => toggle('averias')}
            missingCount={countMissingIn(['Averías actuales'])}
          >
            <OptionGrid
              label="¿Tiene actualmente alguna avería o problema conocido?"
              required
              helper="«No tiene averías» y «Desconocido» son respuestas distintas."
              value={draft.hasCurrentFaults}
              onChange={(v) => onUpdate({ hasCurrentFaults: v })}
              columns={3}
              options={[
                { value: 'si', label: 'Sí' },
                { value: 'no', label: 'No tiene averías' },
                { value: 'desconocido', label: 'Desconocido / no conozco' },
              ]}
            />

            {draft.hasCurrentFaults === 'si' && (
              <div className="space-y-3 pt-2 border-t border-black/[0.05]">
                <MultiSelectGrid
                  label="Áreas afectadas"
                  options={[
                    'Motor',
                    'Caja o transmisión',
                    'Embrague',
                    'Electricidad o electrónica',
                    'Refrigeración',
                    'Dirección o suspensión',
                    'Frenos',
                    'Carrocería',
                    'Interior o equipamiento',
                    'Climatización',
                    'Escape o emisiones',
                    'Otros',
                  ]}
                  selected={draft.faultAreas}
                  onChange={(next) => onUpdate({ faultAreas: next })}
                />
                <textarea
                  rows={2}
                  value={draft.faultSymptoms}
                  onChange={(e) => onUpdate({ faultSymptoms: e.target.value })}
                  placeholder="Síntomas: qué ocurre, cuándo aparece y si afecta al funcionamiento..."
                  className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
                />
                <input
                  type="text"
                  value={draft.faultPendingRepair}
                  onChange={(e) => onUpdate({ faultPendingRepair: e.target.value })}
                  placeholder="Reparación pendiente, si se conoce (opcional)"
                  className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                />
              </div>
            )}

            <OptionGrid
              label="¿Tiene testigos de avería encendidos en el cuadro?"
              required
              value={draft.hasWarningLights}
              onChange={(v) => onUpdate({ hasWarningLights: v })}
              columns={3}
              options={[
                { value: 'si', label: 'Sí' },
                { value: 'no', label: 'No' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            {draft.hasWarningLights === 'si' && (
              <input
                type="text"
                value={draft.warningLightsDetail}
                onChange={(e) => onUpdate({ warningLightsDetail: e.target.value })}
                placeholder="Indica qué testigos están encendidos (ej. Check Engine, ABS, Airbag...)"
                className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
              />
            )}
          </AccordionSection>

          {/* 4.10 Accidentes y daños anteriores */}
          <AccordionSection
            title="9. Accidentes y daños anteriores"
            subtitle="Historial de siniestros pasados (separado de averías actuales)"
            isOpen={!!openSections.accidentes}
            onToggle={() => toggle('accidentes')}
            missingCount={countMissingIn(['Accidentes'])}
          >
            <OptionGrid
              label="¿Ha sufrido accidentes o daños importantes anteriormente?"
              required
              value={draft.hasPastAccidents}
              onChange={(v) => onUpdate({ hasPastAccidents: v })}
              columns={3}
              options={[
                { value: 'si', label: 'Sí' },
                { value: 'no', label: 'No' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            {draft.hasPastAccidents === 'si' && (
              <div className="space-y-3 pt-2 border-t border-black/[0.05]">
                <MultiSelectGrid
                  label="Tipo de daño histórico"
                  options={[
                    'Accidente de circulación',
                    'Golpe de aparcamiento',
                    'Granizo',
                    'Inundación',
                    'Incendio',
                    'Vandalismo',
                    'Otros',
                  ]}
                  selected={draft.accidentTypes}
                  onChange={(next) => onUpdate({ accidentTypes: next })}
                />
                <OptionGrid
                  label="Estado de reparación"
                  required
                  value={draft.accidentRepairState}
                  onChange={(v) => onUpdate({ accidentRepairState: v })}
                  columns={2}
                  options={[
                    { value: 'completa', label: 'Reparados completamente' },
                    { value: 'parcial', label: 'Reparados parcialmente' },
                    { value: 'sin_reparar', label: 'Sin reparar' },
                    { value: 'desconocido', label: 'Desconocido' },
                  ]}
                />
                <textarea
                  rows={2}
                  value={draft.accidentNotes}
                  onChange={(e) => onUpdate({ accidentNotes: e.target.value })}
                  placeholder="Describe lo sucedido, zonas afectadas y reparaciones..."
                  className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
                />
              </div>
            )}
          </AccordionSection>

          {/* 4.11 Uso anterior */}
          <AccordionSection
            title="10. Uso anterior"
            subtitle="Uso habitual previo del vehículo"
            isOpen={!!openSections.uso}
            onToggle={() => toggle('uso')}
            missingCount={countMissingIn(['Uso anterior'])}
          >
            <OptionGrid
              label="Uso anterior principal"
              required
              value={draft.previousUse}
              onChange={(v) => onUpdate({ previousUse: v })}
              columns={3}
              options={[
                { value: 'particular', label: 'Particular' },
                { value: 'profesional', label: 'Profesional' },
                { value: 'empresa', label: 'Empresa' },
                { value: 'taxi_vtc', label: 'Taxi o VTC' },
                { value: 'alquiler', label: 'Alquiler' },
                { value: 'autoescuela', label: 'Autoescuela' },
                { value: 'oficial', label: 'Oficial' },
                { value: 'competicion', label: 'Competición' },
                { value: 'todoterreno', label: 'Todoterreno / campo' },
                { value: 'coleccion', label: 'Colección' },
                { value: 'otros', label: 'Otros' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            <textarea
              rows={2}
              value={draft.previousUseNotes}
              onChange={(e) => onUpdate({ previousUseNotes: e.target.value })}
              placeholder="Observaciones opcionales sobre usos anteriores relevantes..."
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </AccordionSection>

          {/* 4.12 Plazas y configuración (SIN color exterior ni original) */}
          <AccordionSection
            title="11. Plazas y configuración"
            subtitle="Plazas homologadas, número de puertas y carrocería"
            isOpen={!!openSections.configuracion}
            onToggle={() => toggle('configuracion')}
            missingCount={countMissingIn(['Plazas y configuración'])}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <OptionGrid
                label="Plazas homologadas"
                required
                value={draft.seatsCount}
                onChange={(v) => onUpdate({ seatsCount: v })}
                columns={4}
                options={[
                  { value: '2', label: '2' },
                  { value: '4', label: '4' },
                  { value: '5', label: '5' },
                  { value: '7', label: '7+' },
                  { value: 'desconocido', label: 'Desc.' },
                ]}
              />
              <OptionGrid
                label="Número de puertas"
                required
                value={draft.doorsCount}
                onChange={(v) => onUpdate({ doorsCount: v })}
                columns={3}
                options={[
                  { value: '2', label: '2' },
                  { value: '3', label: '3' },
                  { value: '4', label: '4' },
                  { value: '5', label: '5' },
                  { value: '6_o_mas', label: '6 o más' },
                  { value: 'desconocido', label: 'Desc.' },
                ]}
              />
            </div>

            <OptionGrid
              label="Tipo de carrocería"
              required
              value={draft.bodyType}
              onChange={(v) => onUpdate({ bodyType: v })}
              columns={3}
              options={[
                { value: 'berlina', label: 'Berlina' },
                { value: 'coupe', label: 'Coupé' },
                { value: 'cabrio', label: 'Cabrio' },
                { value: 'familiar', label: 'Familiar' },
                { value: 'hatchback', label: 'Hatchback' },
                { value: 'suv', label: 'SUV / Todoterreno' },
                { value: 'monovolumen', label: 'Monovolumen' },
                { value: 'pickup', label: 'Pick-up' },
                { value: 'furgoneta', label: 'Furgoneta' },
                { value: 'otro', label: 'Otro' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </AccordionSection>
        </>
      )}
    </div>
  );
};
