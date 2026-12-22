import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { PublishDraft } from '../../types';
import {
  FieldLabel,
  MultiSelectGrid,
  OptionGrid,
  PrivacyDocNotice,
} from '../../components/publish/FormControls';
import { PhotoUploadBox } from '../../components/publish/PhotoUploadBox';

interface MaintenanceBlockProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

const SubPanel: React.FC<{
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, defaultOpen = false, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-black/[0.07] bg-[#FAFBFD] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-[#F2F5F8] cursor-pointer"
      >
        <span className="text-xs sm:text-[13px] font-extrabold text-[#111315]">
          {title}
        </span>
        {open ? (
          <ChevronDown className="w-4 h-4 text-[#5B636B]" />
        ) : (
          <ChevronRight className="w-4 h-4 text-[#5B636B]" />
        )}
      </button>
      {open && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-black/[0.05] space-y-3.5 bg-white">
          {children}
        </div>
      )}
    </div>
  );
};

export const MaintenanceBlock: React.FC<MaintenanceBlockProps> = ({
  draft,
  onUpdate,
}) => {
  const isClassic = draft.category === 'classic';
  const isManual = draft.transmissionType === 'manual';
  const isRobotized = draft.transmissionType === 'semi_auto';
  const isAutomatic =
    draft.transmissionType === 'automatic' ||
    draft.transmissionType === 'semi_auto' ||
    draft.transmissionType === 'cvt';

  const hasForcedInduction =
    draft.aspirationSystem !== '' &&
    draft.aspirationSystem !== 'atmosferico' &&
    draft.aspirationSystem !== 'desconocido';

  return (
    <div className="space-y-3">
      {isClassic && (
        <div className="rounded-xl bg-[#D8F5F7]/65 border border-[#00B5C2]/30 p-3 text-xs text-[#111315] leading-relaxed">
          <strong>Modo Clásico simplificado:</strong> Mostramos los bloques esenciales de historial, restauraciones, modificaciones y estado mecánico sin exigirte detalles modernos que no tengan sentido en un vehículo clásico.
        </div>
      )}

      {/* 1. Libro y evidencias */}
      <SubPanel title="Libro y evidencias de mantenimiento" defaultOpen>
        <OptionGrid
          label="Libro de mantenimiento"
          required
          value={draft.serviceBook}
          onChange={(v) => onUpdate({ serviceBook: v })}
          columns={4}
          options={[
            { value: 'completo', label: 'Completo' },
            { value: 'incompleto', label: 'Incompleto' },
            { value: 'no_dispone', label: 'No dispone' },
            { value: 'desconocido', label: 'Desconocido' },
          ]}
        />

        <OptionGrid
          label="Facturas de mantenimiento"
          required
          value={draft.invoices}
          onChange={(v) => onUpdate({ invoices: v })}
          columns={4}
          options={[
            { value: 'todas', label: 'Conserva todas' },
            { value: 'algunas', label: 'Conserva algunas' },
            { value: 'ninguna', label: 'Ninguna' },
            { value: 'desconocido', label: 'Desconocido' },
          ]}
        />

        <OptionGrid
          label="Etiquetas o adhesivos de mantenimiento"
          required
          helper="Solo informativo: no es necesario subir fotografías de las etiquetas."
          value={draft.maintenanceStickers}
          onChange={(v) => onUpdate({ maintenanceStickers: v })}
          columns={4}
          options={[
            { value: 'varias', label: 'Varias' },
            { value: 'una', label: 'Una' },
            { value: 'ninguna', label: 'Ninguna' },
            { value: 'desconocido', label: 'Desconocido' },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-black/[0.05]">
          <div>
            <FieldLabel label="Último mantenimiento (fecha/año)" />
            <input
              type="text"
              value={draft.lastServiceYear}
              onChange={(e) => onUpdate({ lastServiceYear: e.target.value })}
              placeholder="Ej. 05/2025 o Desc."
              className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
            />
          </div>
          <div>
            <FieldLabel label="Kilometraje en ese momento" />
            <input
              type="text"
              value={draft.lastServiceKm}
              onChange={(e) => onUpdate({ lastServiceKm: e.target.value })}
              placeholder="Ej. 142.000 km"
              className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
            />
          </div>
          <div>
            <FieldLabel label="Tipo de mantenimiento" />
            <select
              value={draft.lastServiceType}
              onChange={(e) => onUpdate({ lastServiceType: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
            >
              <option value="">Selecciona...</option>
              <option value="aceite_filtros">Aceite y filtros</option>
              <option value="revision_general">Revisión general</option>
              <option value="distribucion">Distribución</option>
              <option value="frenos">Frenos</option>
              <option value="embrague">Embrague</option>
              <option value="neumaticos">Neumáticos</option>
              <option value="refrigeracion">Refrigeración</option>
              <option value="otro">Otro</option>
              <option value="desconocido">Desconocido</option>
            </select>
          </div>
        </div>

        <PrivacyDocNotice compact />
        <PhotoUploadBox
          title="Factura o página del libro (opcional)"
          description="Sube una imagen ocultando tus datos personales y matrícula."
          silhouette="document"
          allowPlateMask={false}
          compact
          photo={draft.serviceProofPhotos[0] ?? null}
          onChange={(ph) => onUpdate({ serviceProofPhotos: ph ? [ph] : [] })}
        />
      </SubPanel>

      {/* 2. Correa de distribución */}
      <SubPanel title="Correa de distribución">
        <OptionGrid
          label="¿Se ha cambiado la correa de distribución?"
          required
          helper="No confundir la correa de distribución con la correa auxiliar / de accesorios."
          value={draft.timingBeltChanged}
          onChange={(v) => onUpdate({ timingBeltChanged: v })}
          columns={2}
          options={[
            { value: 'si', label: 'Sí' },
            { value: 'no', label: 'No' },
            { value: 'desconocido', label: 'Desconocido' },
            { value: 'no_lleva', label: 'No lleva correa (cadena/engranajes)' },
          ]}
        />
        {draft.timingBeltChanged === 'si' && (
          <div className="space-y-3 pt-2 border-t border-black/[0.05]">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel label="Fecha o año" />
                <input
                  type="text"
                  value={draft.timingBeltYear}
                  onChange={(e) => onUpdate({ timingBeltYear: e.target.value })}
                  placeholder="Ej. 2023"
                  className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                />
              </div>
              <div>
                <FieldLabel label="Kilometraje" />
                <input
                  type="text"
                  value={draft.timingBeltKm}
                  onChange={(e) => onUpdate({ timingBeltKm: e.target.value })}
                  placeholder="Ej. 120.000 km"
                  className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                />
              </div>
            </div>
            <OptionGrid
              label="¿Se cambió también la bomba de agua?"
              required
              value={draft.timingBeltWaterPump}
              onChange={(v) => onUpdate({ timingBeltWaterPump: v })}
              columns={3}
              options={[
                { value: 'si', label: 'Sí' },
                { value: 'no', label: 'No' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </div>
        )}
      </SubPanel>

      {/* 3. Embrague y volante motor (solo manual o robotizada/DSG) */}
      {(isManual || isRobotized) && (
        <SubPanel
          title={
            isRobotized
              ? 'Embrague (transmisión robotizada / doble embrague)'
              : 'Embrague y volante motor (cambio manual)'
          }
        >
          <OptionGrid
            label="¿Se ha sustituido el embrague?"
            required
            value={draft.clutchReplaced}
            onChange={(v) => onUpdate({ clutchReplaced: v })}
            columns={3}
            options={[
              { value: 'si', label: 'Sí' },
              { value: 'no', label: 'No' },
              { value: 'desconocido', label: 'Desconocido' },
            ]}
          />
          {draft.clutchReplaced === 'si' && (
            <div className="space-y-3 pt-2 border-t border-black/[0.05]">
              <OptionGrid
                label="Tipo de volante motor"
                required
                value={draft.flywheelType}
                onChange={(v) => onUpdate({ flywheelType: v, flywheelKitDetail: '' })}
                columns={3}
                options={[
                  { value: 'bimasa', label: 'Bimasa' },
                  { value: 'monomasa', label: 'Monomasa' },
                  { value: 'desconocido', label: 'Desconocido' },
                ]}
              />
              {draft.flywheelType === 'bimasa' && (
                <OptionGrid
                  label="Detalle sustitución bimasa"
                  value={draft.flywheelKitDetail}
                  onChange={(v) => onUpdate({ flywheelKitDetail: v })}
                  columns={2}
                  options={[
                    { value: 'kit_con_volante', label: 'Kit completo con volante motor' },
                    { value: 'kit_sin_volante', label: 'Kit embrague conservando volante' },
                  ]}
                />
              )}
              {draft.flywheelType === 'monomasa' && (
                <OptionGrid
                  label="Detalle sustitución monomasa"
                  value={draft.flywheelKitDetail}
                  onChange={(v) => onUpdate({ flywheelKitDetail: v })}
                  columns={2}
                  options={[
                    { value: 'kit_completo', label: 'Kit de embrague completo' },
                    { value: 'desconocido', label: 'Desconocido' },
                  ]}
                />
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel label="Fecha o año" />
                  <input
                    type="text"
                    value={draft.clutchYear}
                    onChange={(e) => onUpdate({ clutchYear: e.target.value })}
                    placeholder="Ej. 2024"
                    className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                  />
                </div>
                <div>
                  <FieldLabel label="Kilometraje" />
                  <input
                    type="text"
                    value={draft.clutchKm}
                    onChange={(e) => onUpdate({ clutchKm: e.target.value })}
                    placeholder="Ej. 165.000 km"
                    className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                  />
                </div>
              </div>
            </div>
          )}
        </SubPanel>
      )}

      {/* 4. Caja automática (solo cuando corresponda) */}
      {isAutomatic && (
        <SubPanel title="Caja automática / transmisión automática">
          <OptionGrid
            label="¿Se ha realizado mantenimiento de la caja?"
            required
            helper="Cambiar el aceite no implica automáticamente que la caja esté certificada."
            value={draft.autoMaintenance}
            onChange={(v) => onUpdate({ autoMaintenance: v })}
            columns={2}
            options={[
              { value: 'periodicamente', label: 'Sí, periódicamente' },
              { value: 'alguna_vez', label: 'Sí, alguna vez' },
              { value: 'no', label: 'No' },
              { value: 'desconocido', label: 'Desconocido' },
            ]}
          />
          {(draft.autoMaintenance === 'periodicamente' ||
            draft.autoMaintenance === 'alguna_vez') && (
            <div className="space-y-3">
              <OptionGrid
                label="Tipo de mantenimiento"
                value={draft.autoMaintenanceType}
                onChange={(v) => onUpdate({ autoMaintenanceType: v })}
                columns={2}
                options={[
                  { value: 'aceite', label: 'Cambio de aceite' },
                  { value: 'aceite_filtro', label: 'Aceite y filtro' },
                  { value: 'aceite_filtro_junta', label: 'Aceite, filtro y junta' },
                  { value: 'completo_fabricante', label: 'Completo según fabricante' },
                  { value: 'otro', label: 'Otro' },
                  { value: 'desconocido', label: 'Desconocido' },
                ]}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={draft.autoLastYear}
                  onChange={(e) => onUpdate({ autoLastYear: e.target.value })}
                  placeholder="Fecha / año último mant."
                  className="h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                />
                <input
                  type="text"
                  value={draft.autoLastKm}
                  onChange={(e) => onUpdate({ autoLastKm: e.target.value })}
                  placeholder="Kilometraje"
                  className="h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                />
              </div>
            </div>
          )}

          <OptionGrid
            label="¿Se ha reparado o sustituido la caja?"
            required
            value={draft.autoRepaired}
            onChange={(v) => onUpdate({ autoRepaired: v })}
            columns={4}
            options={[
              { value: 'reparada', label: 'Sí, reparada' },
              { value: 'sustituida', label: 'Sí, sustituida' },
              { value: 'no', label: 'No' },
              { value: 'desconocido', label: 'Desconocido' },
            ]}
          />
          {(draft.autoRepaired === 'reparada' || draft.autoRepaired === 'sustituida') && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={draft.autoRepairYear}
                  onChange={(e) => onUpdate({ autoRepairYear: e.target.value })}
                  placeholder="Fecha / año"
                  className="h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                />
                <input
                  type="text"
                  value={draft.autoRepairKm}
                  onChange={(e) => onUpdate({ autoRepairKm: e.target.value })}
                  placeholder="Kilometraje"
                  className="h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                />
              </div>
              <textarea
                rows={2}
                value={draft.autoRepairNotes}
                onChange={(e) => onUpdate({ autoRepairNotes: e.target.value })}
                placeholder="Observaciones sobre la reparación o sustitución..."
                className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
              />
            </div>
          )}
        </SubPanel>
      )}

      {/* 5. Turbo y sobrealimentación */}
      <SubPanel title="Turbo y sobrealimentación">
        <OptionGrid
          label="Sistema de admisión / sobrealimentación"
          required
          value={draft.aspirationSystem}
          onChange={(v) => onUpdate({ aspirationSystem: v })}
          columns={3}
          options={[
            { value: 'atmosferico', label: 'Atmosférico / sin turbo' },
            { value: 'turbo', label: 'Turbo' },
            { value: 'compresor', label: 'Compresor volumétrico' },
            { value: 'biturbo', label: 'Biturbo / Twin turbo' },
            { value: 'otro', label: 'Otro' },
            { value: 'desconocido', label: 'Desconocido' },
          ]}
        />
        {hasForcedInduction && (
          <div className="space-y-3 pt-2 border-t border-black/[0.05]">
            <OptionGrid
              label="¿Se ha sustituido o reparado el turbo / compresor?"
              required
              value={draft.turboRepaired}
              onChange={(v) => onUpdate({ turboRepaired: v })}
              columns={4}
              options={[
                { value: 'sustituido', label: 'Sí, sustituido' },
                { value: 'reparado', label: 'Sí, reparado' },
                { value: 'no', label: 'No' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            {(draft.turboRepaired === 'sustituido' || draft.turboRepaired === 'reparado') && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={draft.turboRepairYear}
                    onChange={(e) => onUpdate({ turboRepairYear: e.target.value })}
                    placeholder="Fecha / año"
                    className="h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={draft.turboRepairKm}
                    onChange={(e) => onUpdate({ turboRepairKm: e.target.value })}
                    placeholder="Kilometraje"
                    className="h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
                  />
                </div>
                <OptionGrid
                  label="Componente instalado"
                  value={draft.turboPartCondition}
                  onChange={(v) => onUpdate({ turboPartCondition: v })}
                  columns={3}
                  options={[
                    { value: 'nuevo', label: 'Nuevo' },
                    { value: 'reconstruido', label: 'Reconstruido' },
                    { value: 'usado', label: 'Usado' },
                  ]}
                />
              </>
            )}
            <textarea
              rows={2}
              value={draft.turboNotes}
              onChange={(e) => onUpdate({ turboNotes: e.target.value })}
              placeholder="Observaciones (consumo de aceite, holguras, silbidos, reparaciones pendientes...)"
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
        )}
      </SubPanel>

      {/* 6. Bloques detallados para Usado/Seminuevo (en Clásico quedan opcionales/simplificados) */}
      {!isClassic && (
        <>
          <SubPanel title="Frenos">
            <OptionGrid
              label="Discos sustituidos"
              value={draft.brakesDiscs}
              onChange={(v) => onUpdate({ brakesDiscs: v })}
              columns={3}
              options={[
                { value: 'delanteros', label: 'Delanteros' },
                { value: 'traseros', label: 'Traseros' },
                { value: 'ambos', label: 'Ambos ejes' },
                { value: 'ninguno', label: 'Ninguno' },
                { value: 'no_dispone', label: 'No dispone' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            <OptionGrid
              label="Pastillas sustituidas"
              value={draft.brakesPads}
              onChange={(v) => onUpdate({ brakesPads: v })}
              columns={3}
              options={[
                { value: 'delanteras', label: 'Delanteras' },
                { value: 'traseras', label: 'Traseras' },
                { value: 'ambos', label: 'Ambos ejes' },
                { value: 'ninguna', label: 'Ninguna' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            <MultiSelectGrid
              label="Otras reparaciones de frenos"
              options={['Líquido de frenos', 'Pinzas', 'Latiguillos', 'Bomba de freno', 'Servofreno', 'Otros']}
              selected={draft.brakesOtherRepairs}
              onChange={(next) => onUpdate({ brakesOtherRepairs: next })}
            />
            <OptionGrid
              label="Estado actual de frenos"
              required
              value={draft.brakesStatus}
              onChange={(v) => onUpdate({ brakesStatus: v })}
              columns={3}
              options={[
                { value: 'correcto', label: 'Correcto' },
                { value: 'desgaste', label: 'Con desgaste' },
                { value: 'vibracion_ruido', label: 'Ruidos / vibración' },
                { value: 'requiere_reparacion', label: 'Requiere reparación' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </SubPanel>

          <SubPanel title="Refrigeración">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <OptionGrid
                label="Radiador sustituido"
                value={draft.coolingRadiator}
                onChange={(v) => onUpdate({ coolingRadiator: v })}
                columns={3}
                options={[
                  { value: 'si', label: 'Sí' },
                  { value: 'no', label: 'No' },
                  { value: 'desconocido', label: 'Desc.' },
                ]}
              />
              <OptionGrid
                label="Bomba de agua"
                value={draft.coolingWaterPump}
                onChange={(v) => onUpdate({ coolingWaterPump: v })}
                columns={3}
                options={[
                  { value: 'si', label: 'Sí' },
                  { value: 'no', label: 'No' },
                  { value: 'desconocido', label: 'Desc.' },
                ]}
              />
              <OptionGrid
                label="Termostato"
                value={draft.coolingThermostat}
                onChange={(v) => onUpdate({ coolingThermostat: v })}
                columns={3}
                options={[
                  { value: 'si', label: 'Sí' },
                  { value: 'no', label: 'No' },
                  { value: 'desconocido', label: 'Desc.' },
                ]}
              />
            </div>
            <MultiSelectGrid
              label="Otros elementos de refrigeración intervenidos"
              options={[
                'Refrigerante / limpieza circuito',
                'Manguitos / fugas',
                'Electroventilador',
                'Termocontacto / sensor temp.',
                'Embrague viscoso',
              ]}
              selected={draft.coolingOther}
              onChange={(next) => onUpdate({ coolingOther: next })}
            />
            <OptionGrid
              label="Estado actual de refrigeración"
              required
              value={draft.coolingStatus}
              onChange={(v) => onUpdate({ coolingStatus: v })}
              columns={3}
              options={[
                { value: 'correcto', label: 'Funciona correctamente' },
                { value: 'fugas', label: 'Fugas' },
                { value: 'calienta', label: 'Se calienta más de lo normal' },
                { value: 'problemas_temp', label: 'Problemas de temperatura' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </SubPanel>

          <SubPanel title="Electricidad y batería">
            <OptionGrid
              label="¿Batería sustituida?"
              required
              value={draft.batteryReplaced}
              onChange={(v) => onUpdate({ batteryReplaced: v })}
              columns={3}
              options={[
                { value: 'si', label: 'Sí' },
                { value: 'no', label: 'No' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            {draft.batteryReplaced === 'si' && (
              <input
                type="text"
                value={draft.batteryYear}
                onChange={(e) => onUpdate({ batteryYear: e.target.value })}
                placeholder="Fecha / año sustitución de batería"
                className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-semibold"
              />
            )}
            <MultiSelectGrid
              label="Reparaciones eléctricas importantes"
              options={['Alternador', 'Motor de arranque', 'Cableado', 'Centralita', 'Sensores', 'Otros']}
              selected={draft.electricalRepairs}
              onChange={(next) => onUpdate({ electricalRepairs: next })}
            />
            <OptionGrid
              label="Estado eléctrico actual"
              required
              value={draft.electricalStatus}
              onChange={(v) => onUpdate({ electricalStatus: v })}
              columns={2}
              options={[
                { value: 'correcto', label: 'Funciona correctamente' },
                { value: 'fallos_electricos', label: 'Fallos eléctricos' },
                { value: 'elemento_no_funciona', label: 'Algún elemento no funciona' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </SubPanel>

          <SubPanel title="Dirección y suspensión">
            <MultiSelectGrid
              label="Reparaciones realizadas"
              options={[
                'Amortiguadores',
                'Muelles',
                'Brazos',
                'Silentblocks',
                'Rótulas',
                'Copelas',
                'Cremallera',
                'Bomba dir. asistida',
                'Líquido dirección',
                'Terminales y barras',
                'Otros',
              ]}
              selected={draft.suspensionRepairs}
              onChange={(next) => onUpdate({ suspensionRepairs: next })}
            />
            <OptionGrid
              label="Estado de dirección y suspensión"
              required
              value={draft.suspensionStatus}
              onChange={(v) => onUpdate({ suspensionStatus: v })}
              columns={3}
              options={[
                { value: 'correcto', label: 'Correcto' },
                { value: 'ruidos_holguras', label: 'Ruidos u holguras' },
                { value: 'fugas', label: 'Fugas' },
                { value: 'direccion_dura', label: 'Dirección dura o irregular' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </SubPanel>

          <SubPanel title="Escape y emisiones">
            <MultiSelectGrid
              label="Elementos sustituidos o reparados"
              options={[
                'Silencioso delantero',
                'Catalizador',
                ...(draft.fuelType === 'diesel' ? ['DPF / FAP'] : []),
                'Tramo intermedio',
                'Silencioso trasero',
                'Tubos',
                'Sonda lambda',
                'Otros',
              ]}
              selected={draft.exhaustRepairs}
              onChange={(next) => onUpdate({ exhaustRepairs: next })}
            />
            <OptionGrid
              label="Modificaciones en escape"
              required
              value={draft.exhaustModification}
              onChange={(v) => onUpdate({ exhaustModification: v })}
              columns={2}
              options={[
                { value: 'original', label: 'Original' },
                { value: 'modificado_homologado', label: 'Modificado y homologado' },
                { value: 'modificado_sin_homologar', label: 'Modificado sin homologar' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            <OptionGrid
              label="Estado del escape y emisiones"
              required
              value={draft.exhaustStatus}
              onChange={(v) => onUpdate({ exhaustStatus: v })}
              columns={3}
              options={[
                { value: 'correcto', label: 'Correcto' },
                { value: 'fugas', label: 'Fugas' },
                { value: 'ruido_anormal', label: 'Ruido anormal' },
                { value: 'testigos_emisiones', label: 'Testigos / fallos emisiones' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </SubPanel>

          <SubPanel title="Neumáticos y alineación (historial)">
            <OptionGrid
              label="Sustitución reciente de neumáticos"
              required
              helper="La profundidad y estado de cada rueda se detallarán en el Paso 2."
              value={draft.tiresReplaced}
              onChange={(v) => onUpdate({ tiresReplaced: v })}
              columns={3}
              options={[
                { value: 'cuatro', label: 'Cuatro neumáticos' },
                { value: 'dos', label: 'Dos neumáticos' },
                { value: 'uno', label: 'Un neumático' },
                { value: 'ninguno', label: 'Ninguno' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <OptionGrid
                label="Alineación realizada"
                value={draft.alignmentDone}
                onChange={(v) => onUpdate({ alignmentDone: v })}
                columns={3}
                options={[
                  { value: 'si', label: 'Sí' },
                  { value: 'no', label: 'No' },
                  { value: 'desconocido', label: 'Desc.' },
                ]}
              />
              <OptionGrid
                label="Reparaciones por desgaste irregular"
                value={draft.irregularWearRepairs}
                onChange={(v) => onUpdate({ irregularWearRepairs: v })}
                columns={3}
                options={[
                  { value: 'si', label: 'Sí' },
                  { value: 'no', label: 'No' },
                  { value: 'desconocido', label: 'Desc.' },
                ]}
              />
            </div>
          </SubPanel>

          <SubPanel title="Aire acondicionado y climatización">
            <OptionGrid
              label="Tipo de sistema"
              required
              value={draft.acType}
              onChange={(v) => onUpdate({ acType: v })}
              columns={3}
              options={[
                { value: 'aa', label: 'Aire acondicionado' },
                { value: 'clima_manual', label: 'Climatizador manual' },
                { value: 'clima_auto', label: 'Climatizador automático' },
                { value: 'bizona', label: 'Bizona / multizona' },
                { value: 'no_dispone', label: 'No dispone' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            {draft.acType && draft.acType !== 'no_dispone' && draft.acType !== 'desconocido' && (
              <>
                <OptionGrid
                  label="¿Funciona correctamente?"
                  required
                  value={draft.acWorking}
                  onChange={(v) => onUpdate({ acWorking: v })}
                  columns={4}
                  options={[
                    { value: 'si', label: 'Sí' },
                    { value: 'no', label: 'No' },
                    { value: 'parcialmente', label: 'Parcialmente' },
                    { value: 'desconocido', label: 'Desc.' },
                  ]}
                />
                <MultiSelectGrid
                  label="Mantenimiento o reparaciones"
                  options={['Recarga de gas', 'Fugas', 'Compresor', 'Condensador', 'Otros', 'Ninguno', 'Desconocido']}
                  selected={draft.acRepairs}
                  onChange={(next) => onUpdate({ acRepairs: next })}
                />
              </>
            )}
          </SubPanel>

          <SubPanel title="Alimentación, arranque, colectores/EGR y transmisión">
            <MultiSelectGrid
              label="Alimentación de combustible (elementos reparados)"
              options={[
                'Bomba de combustible',
                ...(draft.fuelType === 'diesel' ? ['Bomba de inyección', 'Inyectores'] : ['Inyectores', 'Carburador']),
                'Filtro',
                'Depósito y conductos',
                'Regulador de presión',
                'Otros',
              ]}
              selected={draft.fuelSystemRepairs}
              onChange={(next) => onUpdate({ fuelSystemRepairs: next })}
            />
            <OptionGrid
              label="Estado de alimentación de combustible"
              required
              value={draft.fuelSystemStatus}
              onChange={(v) => onUpdate({ fuelSystemStatus: v })}
              columns={3}
              options={[
                { value: 'correcto', label: 'Correcto' },
                { value: 'fugas', label: 'Fugas' },
                { value: 'problemas', label: 'Problemas alimentación' },
                { value: 'dificultad_arranque', label: 'Dificultad arranque' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />

            <MultiSelectGrid
              label="Sistema de arranque (sin duplicar motor de arranque)"
              options={[
                'Solenoide',
                'Bendix / piñón de arranque',
                'Corona de arranque',
                ...(draft.fuelType === 'diesel' ? ['Calentadores y relé precalentamiento'] : []),
                'Otros',
              ]}
              selected={draft.startingComponents}
              onChange={(next) => onUpdate({ startingComponents: next })}
            />
            <OptionGrid
              label="Estado del sistema de arranque"
              required
              value={draft.startingStatus}
              onChange={(v) => onUpdate({ startingStatus: v })}
              columns={3}
              options={[
                { value: 'correcto', label: 'Correcto' },
                { value: 'fallos_ocasionales', label: 'Fallos ocasionales' },
                { value: 'no_arranca', label: 'No arranca' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />

            <MultiSelectGrid
              label="Colectores y juntas"
              options={['Colector de admisión', 'Colector de escape', 'Juntas']}
              selected={draft.manifoldsRepairs}
              onChange={(next) => onUpdate({ manifoldsRepairs: next })}
            />
            <OptionGrid
              label="¿Equipa válvula EGR?"
              value={draft.hasEgr}
              onChange={(v) => onUpdate({ hasEgr: v })}
              columns={3}
              options={[
                { value: 'si', label: 'Sí equipa' },
                { value: 'no', label: 'No equipa' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
            {draft.hasEgr === 'si' && (
              <MultiSelectGrid
                label="Intervenciones en EGR"
                options={['Válvula EGR', 'Enfriador EGR']}
                selected={draft.egrRepairs}
                onChange={(next) => onUpdate({ egrRepairs: next })}
              />
            )}

            <MultiSelectGrid
              label="Transmisión y diferencial"
              options={[
                'Aceite diferencial',
                'Palieres',
                'Juntas homocinéticas',
                'Árbol de transmisión',
                'Crucetas',
                'Diferencial',
                'Caja transfer 4x4',
                'Otros',
              ]}
              selected={draft.drivetrainRepairs}
              onChange={(next) => onUpdate({ drivetrainRepairs: next })}
            />
            <OptionGrid
              label="Estado de transmisión y diferencial"
              required
              value={draft.drivetrainStatus}
              onChange={(v) => onUpdate({ drivetrainStatus: v })}
              columns={3}
              options={[
                { value: 'correcto', label: 'Correcto' },
                { value: 'ruidos', label: 'Ruidos o vibraciones' },
                { value: 'holguras', label: 'Holguras' },
                { value: 'fugas', label: 'Fugas' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </SubPanel>
        </>
      )}

      {/* 7. Carrocería, pintura y restauraciones (destacado en Clásico y Usado) */}
      <SubPanel title="Carrocería, pintura y restauraciones" defaultOpen={isClassic}>
        <MultiSelectGrid
          label="Trabajos realizados o relevantes"
          options={[
            'Pintura original',
            'Pintura completa',
            'Pintura parcial',
            'Reparación de golpes',
            'Tratamiento óxido / corrosión',
            'Restauración de carrocería',
            'Sustitución de aletas / capó / puertas',
            'Sustitución de paragolpes / portón',
            'Ninguno',
            'Desconocido',
          ]}
          selected={draft.bodyworkWorks}
          onChange={(next) => onUpdate({ bodyworkWorks: next })}
        />
        <textarea
          rows={2}
          value={draft.bodyworkNotes}
          onChange={(e) => onUpdate({ bodyworkNotes: e.target.value })}
          placeholder="Fecha aproximada, zonas trabajadas o detalles de restauración..."
          className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
        />
      </SubPanel>

      {/* 8. Modificaciones y preparaciones */}
      <SubPanel title="Modificaciones y preparaciones">
        <OptionGrid
          label="¿Tiene modificaciones respecto a su configuración original?"
          required
          value={draft.hasModifications}
          onChange={(v) => onUpdate({ hasModifications: v })}
          columns={3}
          options={[
            { value: 'si', label: 'Sí' },
            { value: 'no', label: 'No' },
            { value: 'desconocido', label: 'Desconocido' },
          ]}
        />
        {draft.hasModifications === 'si' && (
          <div className="space-y-3 pt-2 border-t border-black/[0.05]">
            <MultiSelectGrid
              label="Áreas modificadas"
              options={[
                'Motor',
                'Admisión y escape',
                'Suspensión',
                'Frenos',
                'Transmisión',
                'Carrocería y estética',
                'Interior',
                'Electrónica',
                'Otras',
              ]}
              selected={draft.modificationAreas}
              onChange={(next) => onUpdate({ modificationAreas: next })}
            />
            <OptionGrid
              label="Estado de homologación (declarado por el vendedor)"
              required
              helper="Diferenciamos modificación declarada de homologación comprobada por SHITBID."
              value={draft.modificationHomologation}
              onChange={(v) => onUpdate({ modificationHomologation: v })}
              columns={2}
              options={[
                { value: 'todas', label: 'Todas homologadas' },
                { value: 'algunas', label: 'Algunas homologadas' },
                { value: 'ninguna', label: 'Ninguna homologada' },
                { value: 'no_requieren', label: 'No requieren homologación' },
                { value: 'desconocido', label: 'Desconocido' },
              ]}
            />
          </div>
        )}
      </SubPanel>

      {/* 9. Reparaciones internas y estado del motor */}
      <SubPanel title="Reparaciones internas y estado del motor" defaultOpen={isClassic}>
        <MultiSelectGrid
          label="Reparaciones internas realizadas"
          options={[
            'Junta de culata',
            'Culata reparada / sustituida',
            'Segmentos o pistones',
            'Cojinetes bancada / biela',
            'Cigüeñal',
            'Árbol de levas',
            'Válvulas',
            'Motor reconstruido',
            'Motor sustituido',
            'Ninguna',
            'Desconocido',
          ]}
          selected={draft.engineInternalRepairs}
          onChange={(next) => onUpdate({ engineInternalRepairs: next })}
        />
        <OptionGrid
          label="Estado actual del motor"
          required
          value={draft.engineCurrentState}
          onChange={(v) => onUpdate({ engineCurrentState: v })}
          columns={2}
          options={[
            { value: 'correcto', label: 'Funciona correctamente' },
            { value: 'consume_aceite', label: 'Consume aceite' },
            { value: 'consume_refrigerante', label: 'Consume refrigerante' },
            { value: 'fugas', label: 'Tiene fugas' },
            { value: 'ruidos', label: 'Ruidos anormales' },
            { value: 'perdida_potencia', label: 'Pérdida de potencia' },
            { value: 'no_arranca', label: 'No arranca' },
            { value: 'desconocido', label: 'Desconocido' },
          ]}
        />
        {isClassic && (
          <OptionGrid
            label="Presencia de componentes mecánicos"
            value={draft.classicComponentsPresence}
            onChange={(v) => onUpdate({ classicComponentsPresence: v })}
            columns={3}
            options={[
              { value: 'presentes', label: 'Todos presentes' },
              { value: 'desmontados', label: 'Algunos desmontados' },
              { value: 'ausentes', label: 'Faltan componentes' },
            ]}
          />
        )}
      </SubPanel>
    </div>
  );
};
