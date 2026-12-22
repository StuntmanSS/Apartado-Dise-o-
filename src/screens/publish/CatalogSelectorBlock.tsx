import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { PublishDraft } from '../../types';
import { SHITBID_LOCAL_CATALOG } from '../../data/catalogData';
import { FieldLabel, OptionGrid } from '../../components/publish/FormControls';

interface CatalogSelectorBlockProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
}

const MANUAL_SENTINEL = '__MANUAL__';
const UNKNOWN_SENTINEL = 'Desconocido';
const NA_SENTINEL = 'No aplica';

export const CatalogSelectorBlock: React.FC<CatalogSelectorBlockProps> = ({
  draft,
  onUpdate,
}) => {
  const yearNum = parseInt(draft.catalogYearFilter, 10);
  const hasYearFilter = !Number.isNaN(yearNum) && yearNum >= 1900 && yearNum <= 2030;

  // Ordenar verificados primero y alfabéticamente
  const makes = [...SHITBID_LOCAL_CATALOG].sort((a, b) => {
    const verDiff = Number(b.verified) - Number(a.verified);
    return verDiff !== 0 ? verDiff : a.name.localeCompare(b.name, 'es');
  });
  const selectedMakeObj = !draft.makeIsManual
    ? makes.find((m) => m.name === draft.make)
    : undefined;

  const availableModels = selectedMakeObj
    ? selectedMakeObj.models
        .filter((model) => {
          if (!hasYearFilter) return true;
          return model.generations.some(
            (g) => g.yearStart - 1 <= yearNum && g.yearEnd + 1 >= yearNum
          );
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    : [];

  const selectedModelObj =
    selectedMakeObj && !draft.modelIsManual
      ? selectedMakeObj.models.find((m) => m.name === draft.model)
      : undefined;

  const availableGenerations = selectedModelObj
    ? selectedModelObj.generations.filter((g) => {
        if (!hasYearFilter) return true;
        return g.yearStart - 1 <= yearNum && g.yearEnd + 1 >= yearNum;
      })
    : [];

  const selectedGenObj =
    selectedModelObj && !draft.generationIsManual
      ? selectedModelObj.generations.find((g) => g.name === draft.generation)
      : undefined;

  const availableVersions = selectedGenObj ? selectedGenObj.versions : [];
  const selectedVersionObj =
    selectedGenObj && !draft.versionIsManual
      ? selectedGenObj.versions.find((v) => v.name === draft.version)
      : undefined;

  const availablePowertrains = selectedVersionObj ? selectedVersionObj.powertrains : [];

  const hasAnyManualEntry =
    draft.makeIsManual ||
    draft.modelIsManual ||
    draft.generationIsManual ||
    draft.versionIsManual ||
    draft.engineIsManual;

  const handleMakeSelect = (val: string) => {
    if (val === MANUAL_SENTINEL) {
      onUpdate({
        make: '',
        makeIsManual: true,
        model: '',
        modelIsManual: true,
        generation: '',
        generationIsManual: true,
        version: '',
        versionIsManual: true,
        engineName: '',
        engineIsManual: true,
      });
      return;
    }
    onUpdate({
      make: val,
      makeIsManual: false,
      model: '',
      modelIsManual: false,
      generation: '',
      generationIsManual: false,
      version: '',
      versionIsManual: false,
      engineName: '',
      engineIsManual: false,
    });
  };

  const handleModelSelect = (val: string) => {
    if (val === MANUAL_SENTINEL) {
      onUpdate({
        model: '',
        modelIsManual: true,
        generation: '',
        generationIsManual: true,
        version: '',
        versionIsManual: true,
        engineName: '',
        engineIsManual: true,
      });
      return;
    }
    onUpdate({
      model: val,
      modelIsManual: false,
      generation: '',
      generationIsManual: false,
      version: '',
      versionIsManual: false,
      engineName: '',
      engineIsManual: false,
    });
  };

  const handleGenSelect = (val: string) => {
    if (val === MANUAL_SENTINEL) {
      onUpdate({
        generation: '',
        generationIsManual: true,
        version: '',
        versionIsManual: true,
        engineName: '',
        engineIsManual: true,
      });
      return;
    }
    onUpdate({
      generation: val,
      generationIsManual: false,
      version: '',
      versionIsManual: false,
      engineName: '',
      engineIsManual: false,
    });
  };

  const handleVersionSelect = (val: string) => {
    if (val === MANUAL_SENTINEL) {
      onUpdate({
        version: '',
        versionIsManual: true,
        engineName: '',
        engineIsManual: true,
      });
      return;
    }
    onUpdate({
      version: val,
      versionIsManual: false,
      engineName: '',
      engineIsManual: false,
    });
  };

  const handlePowertrainSelect = (val: string) => {
    if (val === MANUAL_SENTINEL) {
      onUpdate({ engineName: '', engineIsManual: true });
      return;
    }
    if (val === UNKNOWN_SENTINEL) {
      onUpdate({ engineName: UNKNOWN_SENTINEL, engineIsManual: false });
      return;
    }
    const pt = availablePowertrains.find((p) => p.name === val);
    if (pt) {
      const allowedFuel =
        draft.category === 'classic' &&
        pt.fuelType !== 'gasolina' &&
        pt.fuelType !== 'diesel'
          ? ''
          : pt.fuelType;
      const allowedTransmission =
        draft.category === 'classic' &&
        pt.transmissionType !== 'manual' &&
        pt.transmissionType !== 'automatic'
          ? ''
          : pt.transmissionType;
      onUpdate({
        engineName: pt.name,
        engineIsManual: false,
        engineCode: pt.engineCode,
        displacementCc: pt.displacementCc,
        powerHp: pt.powerHp,
        powerKw: pt.powerKw,
        transmissionType: allowedTransmission,
        gearsCount: pt.gearsCount,
        fuelType: allowedFuel,
      });
    } else {
      onUpdate({ engineName: val, engineIsManual: false });
    }
  };

  return (
    <div className="space-y-4">
      {/* Filtro orientativo de año para catálogo */}
      <div className="rounded-xl bg-[#F4F7F9] p-3 border border-black/[0.05]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#111315]">
              Catálogo propio SHITBID (simulado local)
            </p>
            <p className="text-[11px] text-[#5B636B]">
              Selecciona paso a paso o elige «No aparece / Introducir manualmente» en cualquier nivel.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="cat-year-filter" className="text-[11px] font-bold text-[#525A62]">
              Filtrar por año:
            </label>
            <input
              id="cat-year-filter"
              type="number"
              min={1900}
              max={2027}
              placeholder="Ej. 1998"
              value={draft.catalogYearFilter}
              onChange={(e) => onUpdate({ catalogYearFilter: e.target.value })}
              className="w-24 h-8 px-2.5 rounded-lg bg-white border border-black/10 text-xs font-bold text-[#111315] focus:outline-none focus:ring-2 focus:ring-[#00B5C2]"
            />
            {draft.catalogYearFilter && (
              <button
                type="button"
                onClick={() => onUpdate({ catalogYearFilter: '' })}
                className="text-[11px] font-bold text-[#009AA6] hover:underline cursor-pointer"
              >
                Ver todos
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 1. MARCA y 2. MODELO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <FieldLabel label="Marca" required />
          {!draft.makeIsManual ? (
            <select
              value={draft.make}
              onChange={(e) => handleMakeSelect(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            >
              <option value="">Selecciona marca ({makes.length} en catálogo)...</option>
              {makes.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name} {m.verified ? '✓' : ''}
                </option>
              ))}
              <option value={MANUAL_SENTINEL}>
                + No aparece / Introducir manualmente
              </option>
            </select>
          ) : (
            <div className="space-y-1.5">
              <input
                type="text"
                value={draft.make}
                onChange={(e) => onUpdate({ make: e.target.value })}
                placeholder="Escribe la marca (ej. SEAT, Pegaso...)"
                className="w-full h-11 px-3 rounded-xl bg-white border border-[#00B5C2] text-sm font-semibold text-[#111315] focus:outline-none focus:ring-2 focus:ring-[#00B5C2]"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdate({ make: '', makeIsManual: false, modelIsManual: false })
                }
                className="text-[11px] font-bold text-[#009AA6] hover:underline cursor-pointer"
              >
                Volver a elegir del catálogo
              </button>
            </div>
          )}
        </div>

        <div>
          <FieldLabel label="Modelo" required />
          {!draft.modelIsManual && selectedMakeObj ? (
            <select
              value={draft.model}
              onChange={(e) => handleModelSelect(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            >
              <option value="">
                {availableModels.length > 0
                  ? `Selecciona modelo (${availableModels.length})...`
                  : 'Sin modelos para ese año (elige manual o quita filtro)'}
              </option>
              {availableModels.map((mod) => (
                <option key={mod.id} value={mod.name}>
                  {mod.name} {mod.verified ? '✓' : ''}
                </option>
              ))}
              <option value={MANUAL_SENTINEL}>
                + No aparece / Introducir manualmente
              </option>
            </select>
          ) : (
            <div className="space-y-1.5">
              <input
                type="text"
                value={draft.model}
                onChange={(e) =>
                  onUpdate({ model: e.target.value, modelIsManual: true })
                }
                placeholder="Escribe el modelo (ej. 131, Trans Am...)"
                className="w-full h-11 px-3 rounded-xl bg-white border border-[#00B5C2] text-sm font-semibold text-[#111315] focus:outline-none focus:ring-2 focus:ring-[#00B5C2]"
              />
              {selectedMakeObj && (
                <button
                  type="button"
                  onClick={() => onUpdate({ model: '', modelIsManual: false })}
                  className="text-[11px] font-bold text-[#009AA6] hover:underline cursor-pointer"
                >
                  Volver a elegir del catálogo
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. GENERACIÓN y 4. VERSIÓN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <FieldLabel
            label="Generación"
            helper="Puedes marcar «Desconocido» o «No aplica» si no corresponde."
          />
          {!draft.generationIsManual && selectedModelObj ? (
            <select
              value={draft.generation}
              onChange={(e) => handleGenSelect(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            >
              <option value="">Selecciona generación...</option>
              {availableGenerations.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.name}
                </option>
              ))}
              <option value={UNKNOWN_SENTINEL}>Desconocido</option>
              <option value={NA_SENTINEL}>No aplica</option>
              <option value={MANUAL_SENTINEL}>
                + No aparece / Introducir manualmente
              </option>
            </select>
          ) : (
            <div className="flex gap-1.5">
              <input
                type="text"
                value={draft.generation}
                onChange={(e) =>
                  onUpdate({ generation: e.target.value, generationIsManual: true })
                }
                placeholder="Ej. E46, Supermirafiori, Mk2..."
                className="flex-1 h-11 px-3 rounded-xl bg-white border border-black/[0.12] text-sm font-semibold text-[#111315] focus:outline-none focus:ring-2 focus:ring-[#00B5C2]"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdate({ generation: UNKNOWN_SENTINEL, generationIsManual: false })
                }
                className="px-2.5 h-11 rounded-xl bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[11px] font-bold text-[#3A434D] shrink-0 cursor-pointer"
              >
                Desc.
              </button>
            </div>
          )}
        </div>

        <div>
          <FieldLabel label="Versión / acabado" />
          {!draft.versionIsManual && selectedGenObj ? (
            <select
              value={draft.version}
              onChange={(e) => handleVersionSelect(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            >
              <option value="">Selecciona versión...</option>
              {availableVersions.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name}
                </option>
              ))}
              <option value={UNKNOWN_SENTINEL}>Desconocido</option>
              <option value={NA_SENTINEL}>No aplica / Estándar</option>
              <option value={MANUAL_SENTINEL}>
                + No aparece / Introducir manualmente
              </option>
            </select>
          ) : (
            <div className="flex gap-1.5">
              <input
                type="text"
                value={draft.version}
                onChange={(e) =>
                  onUpdate({ version: e.target.value, versionIsManual: true })
                }
                placeholder="Ej. GTI, 1600 TC, Limited..."
                className="flex-1 h-11 px-3 rounded-xl bg-white border border-black/[0.12] text-sm font-semibold text-[#111315] focus:outline-none focus:ring-2 focus:ring-[#00B5C2]"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdate({ version: UNKNOWN_SENTINEL, versionIsManual: false })
                }
                className="px-2.5 h-11 rounded-xl bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[11px] font-bold text-[#3A434D] shrink-0 cursor-pointer"
              >
                Desc.
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 5. MOTORIZACIÓN y CÓDIGO DE MOTOR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <FieldLabel
            label="Motorización"
            required
            helper="Al elegir del catálogo se autorrellenan los datos técnicos (editables)."
          />
          {!draft.engineIsManual && selectedVersionObj ? (
            <select
              value={draft.engineName}
              onChange={(e) => handlePowertrainSelect(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            >
              <option value="">Selecciona motorización...</option>
              {availablePowertrains.map((pt) => (
                <option key={pt.id} value={pt.name}>
                  {pt.name} ({pt.displacementCc} cc · {pt.engineCode})
                </option>
              ))}
              <option value={UNKNOWN_SENTINEL}>Desconocido</option>
              <option value={MANUAL_SENTINEL}>
                + No aparece / Introducir manualmente
              </option>
            </select>
          ) : (
            <div className="flex gap-1.5">
              <input
                type="text"
                value={draft.engineName}
                onChange={(e) =>
                  onUpdate({ engineName: e.target.value, engineIsManual: true })
                }
                placeholder="Ej. 2.0 16V 150 CV o Sin motor"
                className="flex-1 h-11 px-3 rounded-xl bg-white border border-black/[0.12] text-sm font-semibold text-[#111315] focus:outline-none focus:ring-2 focus:ring-[#00B5C2]"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdate({ engineName: UNKNOWN_SENTINEL, engineIsManual: false })
                }
                className="px-2.5 h-11 rounded-xl bg-[#EDF1F4] hover:bg-[#E1E7EC] text-[11px] font-bold text-[#3A434D] shrink-0 cursor-pointer"
              >
                Desc.
              </button>
            </div>
          )}
        </div>

        <div>
          <FieldLabel
            label="Código de motor"
            helper="Opcional. Pulsa «Desc.» si no lo conoces."
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={draft.engineCode}
              onChange={(e) => onUpdate({ engineCode: e.target.value })}
              placeholder="Ej. M54B30, EJ205, LS1..."
              className="flex-1 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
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

      {/* Aviso de entrada manual pendiente de revisión de catálogo */}
      {hasAnyManualEntry ? (
        <div className="rounded-xl bg-[#FEF3C7]/80 border border-[#F59E0B]/40 p-3 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          <p className="text-xs text-[#78350F] leading-snug">
            <strong className="font-extrabold">Pendiente de revisión del catálogo:</strong> Has introducido datos manualmente. Puedes continuar y publicar sin bloqueos; tu aportación quedará pendiente de validación interna antes de incorporarse al catálogo público.
          </p>
        </div>
      ) : draft.engineName && draft.engineName !== UNKNOWN_SENTINEL ? (
        <div className="rounded-xl bg-[#D8F5F7]/60 border border-[#00B5C2]/30 p-2.5 flex items-center gap-2 text-xs text-[#0B0C0E] font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#009AA6] shrink-0" />
          Registro verificado del catálogo local SHITBID · Puedes editar los datos técnicos abajo si tu unidad difiere.
        </div>
      ) : null}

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
              className="flex-1 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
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
              onChange={(e) => onUpdate({ firstRegistrationYear: e.target.value })}
              placeholder="Ej. 1994"
              className="flex-1 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
            <button
              type="button"
              onClick={() => onUpdate({ firstRegistrationYear: UNKNOWN_SENTINEL })}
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
              className="flex-1 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-semibold text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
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
