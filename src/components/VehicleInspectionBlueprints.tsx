import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CameraOff, Info, X } from 'lucide-react';
import { PublishDraft } from '../types';
import camaroBlueprintGeneral from '../assets/images/camaro4_blueprint_general_1797941683808.jpg';
import camaroBlueprintDetail from '../assets/images/camaro4_blueprint_detail_1797941682881.jpg';
import {
  formatInteriorState,
  formatYesNoUnknown,
} from '../utils/listingFormatters';

interface VehicleInspectionBlueprintsProps {
  draft: PublishDraft;
  vehicleName: string;
}

interface BlueprintSpot {
  id: string;
  number: string;
  label: string;
  group: 'general' | 'detail';
  kind: 'exterior' | 'wheel' | 'interior' | 'engine' | 'damage';
  /** Coordenada del círculo numerado en viewBox 1000x562 */
  pinX: number;
  pinY: number;
  /** Coordenada de destino de la flecha (si difiere del pin, se dibuja flecha) */
  targetX?: number;
  targetY?: number;
  photoUrl: string | null;
  summary: string;
  extraNotes?: string;
}

function buildBlueprintSpots(draft: PublishDraft): {
  generalSpots: BlueprintSpot[];
  detailSpots: BlueprintSpot[];
} {
  const generalSpots: BlueprintSpot[] = [
    {
      id: 'gen-1',
      number: '1',
      label: 'Tres cuartos delantero (Portada)',
      group: 'general',
      kind: 'exterior',
      pinX: 88,
      pinY: 486,
      targetX: 140,
      targetY: 406,
      photoUrl: draft.exteriorPhotos.three_quarter_front?.dataUrl ?? null,
      summary: 'Vista diagonal delantera izquierda (portada del anuncio).',
    },
    {
      id: 'gen-2',
      number: '2',
      label: 'Parte frontal',
      group: 'general',
      kind: 'exterior',
      pinX: 40,
      pinY: 281,
      targetX: 80,
      targetY: 281,
      photoUrl: draft.exteriorPhotos.front?.dataUrl ?? null,
      summary: 'Frontal completo, paragolpes, ópticas y capó.',
    },
    {
      id: 'gen-3',
      number: '3',
      label: 'Lateral izquierdo',
      group: 'general',
      kind: 'exterior',
      pinX: 545,
      pinY: 520,
      targetX: 545,
      targetY: 462,
      photoUrl: draft.exteriorPhotos.left_side?.dataUrl ?? null,
      summary: 'Perfil completo del lado del conductor.',
    },
    {
      id: 'gen-4',
      number: '4',
      label: 'Lateral derecho',
      group: 'general',
      kind: 'exterior',
      pinX: 545,
      pinY: 42,
      targetX: 545,
      targetY: 100,
      photoUrl: draft.exteriorPhotos.right_side?.dataUrl ?? null,
      summary: 'Perfil completo del lado del acompañante.',
    },
    {
      id: 'gen-5',
      number: '5',
      label: 'Tres cuartos trasero',
      group: 'general',
      kind: 'exterior',
      pinX: 912,
      pinY: 486,
      targetX: 862,
      targetY: 410,
      photoUrl: draft.exteriorPhotos.three_quarter_rear?.dataUrl ?? null,
      summary: 'Diagonal trasera mostrando zaga, alerón y lateral.',
    },
    {
      id: 'gen-6',
      number: '6',
      label: 'Parte trasera',
      group: 'general',
      kind: 'exterior',
      pinX: 960,
      pinY: 281,
      targetX: 920,
      targetY: 281,
      photoUrl: draft.exteriorPhotos.rear?.dataUrl ?? null,
      summary: 'Vista trasera completa, pilotos, paragolpes y salidas de escape.',
    },
    {
      id: 'gen-7',
      number: '7',
      label: 'Techo y otros detalles exteriores',
      group: 'general',
      kind: 'exterior',
      pinX: 572,
      pinY: 281,
      photoUrl: draft.exteriorPhotos.other_detail?.dataUrl ?? null,
      summary: 'Techo, molduras, cristales o detalles adicionales de carrocería.',
      extraNotes: draft.bodyworkNotes || undefined,
    },
    {
      id: 'gen-8',
      number: '8',
      label: 'Vano motor y mecánica',
      group: 'general',
      kind: 'engine',
      pinX: 205,
      pinY: 281,
      photoUrl:
        draft.enginePhotos.engine_bay?.dataUrl ??
        draft.enginePhotos.mech_details?.dataUrl ??
        null,
      summary:
        [draft.engineName, draft.powerHp ? `${draft.powerHp} CV` : '']
          .filter(Boolean)
          .join(' · ') || 'Vano motor declarado por el vendedor.',
      extraNotes: draft.engineStepNotes || draft.engineNotes || undefined,
    },
  ];

  const fl = draft.wheels.front_left;
  const fr = draft.wheels.front_right;
  const rl = draft.wheels.rear_left;
  const rr = draft.wheels.rear_right;
  const sp = draft.wheels.spare;

  const dashState = formatInteriorState(draft.interiorStates.dashboard).label;
  const seatState = formatInteriorState(draft.interiorStates.seats).label;
  const doorState = formatInteriorState(draft.interiorStates.doorPanels).label;

  const detailSpots: BlueprintSpot[] = [
    // Ruedas (1 a 5)
    {
      id: 'det-1',
      number: '1',
      label: 'Rueda delantera izquierda',
      group: 'detail',
      kind: 'wheel',
      pinX: 248,
      pinY: 520,
      targetX: 248,
      targetY: 465,
      photoUrl: fl.photo?.dataUrl ?? null,
      summary:
        [fl.condition, fl.treadDepth, fl.notes].filter(Boolean).join(' · ') ||
        'Sin datos de neumático.',
      extraNotes: fl.damages || undefined,
    },
    {
      id: 'det-2',
      number: '2',
      label: 'Rueda delantera derecha',
      group: 'detail',
      kind: 'wheel',
      pinX: 248,
      pinY: 42,
      targetX: 248,
      targetY: 112,
      photoUrl: fr.photo?.dataUrl ?? null,
      summary:
        [fr.condition, fr.treadDepth, fr.notes].filter(Boolean).join(' · ') ||
        'Sin datos de neumático.',
      extraNotes: fr.damages || undefined,
    },
    {
      id: 'det-3',
      number: '3',
      label: 'Rueda trasera izquierda',
      group: 'detail',
      kind: 'wheel',
      pinX: 748,
      pinY: 520,
      targetX: 748,
      targetY: 465,
      photoUrl: rl.photo?.dataUrl ?? null,
      summary:
        [rl.condition, rl.treadDepth, rl.notes].filter(Boolean).join(' · ') ||
        'Sin datos de neumático.',
      extraNotes: rl.damages || undefined,
    },
    {
      id: 'det-4',
      number: '4',
      label: 'Rueda trasera derecha',
      group: 'detail',
      kind: 'wheel',
      pinX: 748,
      pinY: 42,
      targetX: 748,
      targetY: 112,
      photoUrl: rr.photo?.dataUrl ?? null,
      summary:
        [rr.condition, rr.treadDepth, rr.notes].filter(Boolean).join(' · ') ||
        'Sin datos de neumático.',
      extraNotes: rr.damages || undefined,
    },
    {
      id: 'det-5',
      number: '5',
      label: 'Maletero / Rueda de repuesto',
      group: 'detail',
      kind: 'wheel',
      pinX: 938,
      pinY: 281,
      targetX: 838,
      targetY: 281,
      photoUrl: sp.photo?.dataUrl ?? draft.interiorPhotos.trunk?.dataUrl ?? null,
      summary: `Rueda de repuesto: ${formatYesNoUnknown(draft.hasSpareWheel)}${
        sp.condition ? ` · ${sp.condition}` : ''
      }`,
      extraNotes: sp.notes || undefined,
    },

    // Interior (6 a 9)
    {
      id: 'det-6',
      number: '6',
      label: 'Interior · Salpicadero y cuadro',
      group: 'detail',
      kind: 'interior',
      pinX: 416,
      pinY: 281,
      photoUrl:
        draft.interiorPhotos.dashboard?.dataUrl ??
        draft.interiorPhotos.instrument_cluster?.dataUrl ??
        null,
      summary: `Salpicadero: ${dashState}`,
      extraNotes: draft.interiorNotes || undefined,
    },
    {
      id: 'det-7',
      number: '7',
      label: 'Interior · Asientos y desgaste',
      group: 'detail',
      kind: 'interior',
      pinX: 540,
      pinY: 368,
      photoUrl:
        draft.interiorPhotos.front_seats?.dataUrl ??
        draft.interiorPhotos.interior_defects?.dataUrl ??
        null,
      summary: `Asientos: ${seatState} · Tapicería: ${
        formatInteriorState(draft.interiorStates.upholstery).label
      }`,
      extraNotes: draft.interiorNotes || undefined,
    },
    {
      id: 'det-8',
      number: '8',
      label: 'Interior · Plazas traseras',
      group: 'detail',
      kind: 'interior',
      pinX: 686,
      pinY: 281,
      photoUrl: draft.interiorPhotos.rear_seats?.dataUrl ?? null,
      summary: 'Banqueta trasera y guarnecidos posteriores.',
    },
    {
      id: 'det-9',
      number: '9',
      label: 'Interior · Paneles de puertas',
      group: 'detail',
      kind: 'interior',
      pinX: 545,
      pinY: 162,
      targetX: 545,
      targetY: 112,
      photoUrl: draft.interiorPhotos.door_panels?.dataUrl ?? null,
      summary: `Paneles de puertas: ${doorState}`,
    },

    // Daños exteriores (10 a 13)
    {
      id: 'det-10',
      number: '10',
      label: 'Daño 1 · Pintura / barniz frontal',
      group: 'detail',
      kind: 'damage',
      pinX: 62,
      pinY: 158,
      targetX: 114,
      targetY: 205,
      photoUrl: draft.exteriorPhotos.damage_1?.dataUrl ?? null,
      summary:
        draft.exteriorDamageTypes.length > 0
          ? draft.exteriorDamageTypes.join(' · ')
          : 'Zona de daño exterior 1',
      extraNotes: draft.exteriorDamagesNotes || undefined,
    },
    {
      id: 'det-11',
      number: '11',
      label: 'Daño 2 · Arañazo / golpe lateral',
      group: 'detail',
      kind: 'damage',
      pinX: 465,
      pinY: 520,
      targetX: 492,
      targetY: 465,
      photoUrl: draft.exteriorPhotos.damage_2?.dataUrl ?? null,
      summary: 'Arañazo y roce superficial en panel lateral del conductor.',
      extraNotes: draft.exteriorDamagesNotes || undefined,
    },
    {
      id: 'det-12',
      number: '12',
      label: 'Daño 3 · Óxido / corrosión',
      group: 'detail',
      kind: 'damage',
      pinX: 622,
      pinY: 520,
      targetX: 622,
      targetY: 465,
      photoUrl: draft.exteriorPhotos.damage_3?.dataUrl ?? null,
      summary: draft.exteriorPhotos.damage_3
        ? 'Desperfecto de óxido o corrosión documentado.'
        : 'Sin daño de óxido o corrosión declarado en esta zona.',
    },
    {
      id: 'det-13',
      number: '13',
      label: 'Daño 4 · Lunas / paragolpes',
      group: 'detail',
      kind: 'damage',
      pinX: 356,
      pinY: 42,
      targetX: 356,
      targetY: 185,
      photoUrl:
        draft.exteriorPhotos.damage_4?.dataUrl ??
        draft.exteriorPhotos.damage_5?.dataUrl ??
        draft.exteriorPhotos.damage_6?.dataUrl ??
        null,
      summary:
        draft.exteriorPhotos.damage_4 ||
        draft.exteriorPhotos.damage_5 ||
        draft.exteriorPhotos.damage_6
          ? 'Desperfecto adicional en lunas, pintura o paragolpes.'
          : 'Sin daños en parabrisas ni paragolpes declarados en esta zona.',
    },
  ];

  return { generalSpots, detailSpots };
}

type PinPalette = {
  fill: string;
  halo: string;
  stroke: string;
  text: string;
  line: string;
  markerSuffix: 'active' | 'damage' | 'missing';
};

function getSpotPalette(spot: BlueprintSpot, isHighlighted: boolean): PinPalette {
  const hasPhoto = Boolean(spot.photoUrl);

  // Sin foto -> NARANJA siempre
  if (!hasPhoto) {
    return {
      fill: isHighlighted ? '#EA580C' : '#F97316',
      halo: 'rgba(249, 115, 22, 0.22)',
      stroke: '#FFFFFF',
      text: '#FFFFFF',
      line: '#EA580C',
      markerSuffix: 'missing',
    };
  }

  // Daños con foto -> ROJO
  if (spot.kind === 'damage') {
    return {
      fill: isHighlighted ? '#B91C1C' : '#DC2626',
      halo: 'rgba(220, 38, 38, 0.24)',
      stroke: '#FFFFFF',
      text: '#FFFFFF',
      line: '#DC2626',
      markerSuffix: 'damage',
    };
  }

  // Resto de zonas con foto -> TURQUESA
  return {
    fill: isHighlighted ? '#008C96' : '#00A8B5',
    halo: 'rgba(0, 181, 194, 0.24)',
    stroke: '#FFFFFF',
    text: '#FFFFFF',
    line: '#009AA6',
    markerSuffix: 'active',
  };
}

interface BlueprintCanvasProps {
  title: string;
  subtitle: string;
  blueprintSrc: string;
  blueprintAlt: string;
  spots: BlueprintSpot[];
  markerPrefix: string;
  selectedSpotId: string | null;
  onSelectSpot: (spot: BlueprintSpot) => void;
}

const BlueprintCanvas: React.FC<BlueprintCanvasProps> = ({
  title,
  subtitle,
  blueprintSrc,
  blueprintAlt,
  spots,
  markerPrefix,
  selectedSpotId,
  onSelectSpot,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-[#111315]">
            {title}
          </h3>
          <p className="text-xs text-[#5B636B] mt-0.5">{subtitle}</p>
        </div>
        <span className="text-xs font-bold text-[#009AA6] tabular-nums">
          {spots.filter((s) => Boolean(s.photoUrl)).length} / {spots.length} con foto
        </span>
      </div>

      {/* Plano interactivo 16:9 con silueta Camaro 4ª gen., flechas y círculos numerados grandes */}
      <div className="relative w-full aspect-[16/9] rounded-[16px] bg-white border border-black/[0.08] overflow-hidden select-none">
        <img
          src={blueprintSrc}
          alt={blueprintAlt}
          draggable={false}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        <svg
          viewBox="0 0 1000 562"
          className="absolute inset-0 w-full h-full"
          role="img"
          aria-label={`Mapa interactivo de zonas: ${title}`}
        >
          <defs>
            <marker
              id={`${markerPrefix}-arrow-active`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#009AA6" />
            </marker>
            <marker
              id={`${markerPrefix}-arrow-damage`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#DC2626" />
            </marker>
            <marker
              id={`${markerPrefix}-arrow-missing`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#EA580C" />
            </marker>
          </defs>

          {/* Flechas direccionales desde cada círculo numerado a la zona correspondiente */}
          {spots.map((spot) => {
            if (spot.targetX === undefined || spot.targetY === undefined) return null;
            const palette = getSpotPalette(spot, hoveredId === spot.id);

            return (
              <line
                key={`line-${spot.id}`}
                x1={spot.pinX}
                y1={spot.pinY}
                x2={spot.targetX}
                y2={spot.targetY}
                stroke={palette.line}
                strokeWidth={spot.photoUrl ? 2.8 : 2.2}
                strokeDasharray={spot.photoUrl ? undefined : '5 4'}
                markerEnd={`url(#${markerPrefix}-arrow-${palette.markerSuffix})`}
                className="pointer-events-none"
              />
            );
          })}

          {/* Círculos numerados ampliados (tocar para abrir una única imagen con cierre X) */}
          {spots.map((spot) => {
            const isHighlighted = hoveredId === spot.id || selectedSpotId === spot.id;
            const palette = getSpotPalette(spot, isHighlighted);

            return (
              <g
                key={spot.id}
                role="button"
                tabIndex={0}
                aria-label={`${spot.number}. ${spot.label}${
                  spot.photoUrl
                    ? ' (toca para ver la fotografía)'
                    : ' (el vendedor no ha incluido imagen de esta vista)'
                }`}
                onClick={() => onSelectSpot(spot)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSpot(spot);
                  }
                }}
                onMouseEnter={() => setHoveredId(spot.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer focus:outline-none"
              >
                <title>{`${spot.number}. ${spot.label}`}</title>
                <circle
                  cx={spot.pinX}
                  cy={spot.pinY}
                  r={isHighlighted ? 30 : 27}
                  fill={palette.halo}
                />
                <circle
                  cx={spot.pinX}
                  cy={spot.pinY}
                  r={23}
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={3}
                />
                <text
                  x={spot.pinX}
                  y={spot.pinY + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={palette.text}
                  fontSize="18"
                  fontWeight="800"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  className="pointer-events-none select-none"
                >
                  {spot.number}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const VehicleInspectionBlueprints: React.FC<
  VehicleInspectionBlueprintsProps
> = ({ draft, vehicleName }) => {
  const { generalSpots, detailSpots } = useMemo(
    () => buildBlueprintSpots(draft),
    [draft]
  );

  // Solo una imagen abierta a la vez
  const [selectedSpot, setSelectedSpot] = useState<BlueprintSpot | null>(null);

  useEffect(() => {
    setSelectedSpot(null);
  }, [draft.id]);

  useEffect(() => {
    if (!selectedSpot) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedSpot(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSpot]);

  const activeBadgeClass =
    !selectedSpot?.photoUrl
      ? 'bg-[#F97316] text-white'
      : selectedSpot.kind === 'damage'
      ? 'bg-[#DC2626] text-white'
      : 'bg-[#00A8B5] text-white';

  return (
    <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6 space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-lg font-extrabold text-[#111315]">
          Mapa interactivo de inspección fotográfica
        </h2>
        <p className="text-xs sm:text-sm text-[#5B636B] leading-relaxed">
          Toca cualquier número sobre las siluetas de {vehicleName} para abrir su
          fotografía individual y ciérrala cuando quieras con la <strong>X</strong>.
        </p>

        {/* Leyenda de colores */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-bold text-[#3D454D]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#00A8B5]" />
            Vista con foto
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#DC2626]" />
            Daño exterior
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#F97316]" />
            Sin foto subida
          </span>
        </div>
      </div>

      {/* Silueta 1: Vista general y vano motor */}
      <BlueprintCanvas
        title="1. Vista general, carrocería y vano motor"
        subtitle="Delantero, laterales, trasera, techo y motor"
        blueprintSrc={camaroBlueprintGeneral}
        blueprintAlt="Silueta superior de Chevrolet Camaro cuarta generación para vista general"
        spots={generalSpots}
        markerPrefix="bp-gen"
        selectedSpotId={selectedSpot?.id ?? null}
        onSelectSpot={setSelectedSpot}
      />

      <div className="border-t border-black/[0.08]" />

      {/* Silueta 2: Ruedas, daños exteriores e interior */}
      <BlueprintCanvas
        title="2. Ruedas, daños exteriores e interior"
        subtitle="Las 4 ruedas, repuesto, habitáculo, asientos y desperfectos declarados"
        blueprintSrc={camaroBlueprintDetail}
        blueprintAlt="Silueta técnica detallada de Chevrolet Camaro cuarta generación con ruedas, interior y daños"
        spots={detailSpots}
        markerPrefix="bp-det"
        selectedSpotId={selectedSpot?.id ?? null}
        onSelectSpot={setSelectedSpot}
      />

      {/* Visor fijo de una única imagen abierta al tocar un número, con botón X para cerrar */}
      {selectedSpot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedSpot.number}. ${selectedSpot.label}`}
          onClick={() => setSelectedSpot(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-[22px] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-black/[0.08]"
          >
            {/* Cabecera con número, título y botón X para cerrar */}
            <div className="px-4 py-3 border-b border-black/[0.07] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-8 h-8 rounded-full text-sm font-extrabold tabular-nums flex items-center justify-center shrink-0 ${activeBadgeClass}`}
                >
                  {selectedSpot.number}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#5B636B]">
                    {selectedSpot.group === 'general'
                      ? 'Vista general'
                      : 'Ruedas, daños e interior'}
                  </p>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#111315] truncate">
                    {selectedSpot.label}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSpot(null)}
                aria-label="Cerrar imagen"
                className="w-10 h-10 rounded-full bg-[#F2F4F7] hover:bg-[#E4E8ED] active:scale-95 text-[#111315] flex items-center justify-center shrink-0 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>

            {/* Fotografía individual o aviso naranja si el vendedor no incluyó imagen */}
            {selectedSpot.photoUrl ? (
              <div className="w-full aspect-[4/3] bg-[#0B0C0E] overflow-hidden">
                <img
                  src={selectedSpot.photoUrl}
                  alt={selectedSpot.label}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-full py-10 px-6 bg-[#FFF7ED] border-b border-[#FED7AA] flex flex-col items-center justify-center text-center gap-2.5">
                <span className="w-12 h-12 rounded-2xl bg-[#F97316] text-white flex items-center justify-center shadow-sm">
                  <CameraOff className="w-6 h-6" />
                </span>
                <p className="text-sm sm:text-base font-extrabold text-[#9A3412]">
                  El vendedor no ha incluido imagen de esta vista
                </p>
              </div>
            )}

            {/* Información declarada de esa zona */}
            <div className="px-4 py-3.5 bg-white flex items-start gap-2.5">
              {selectedSpot.kind === 'damage' && selectedSpot.photoUrl ? (
                <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              ) : !selectedSpot.photoUrl ? (
                <Info className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-[#009AA6] shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5 text-xs sm:text-sm">
                <p className="font-bold text-[#111315]">{selectedSpot.summary}</p>
                {selectedSpot.extraNotes && (
                  <p className="text-[#4B535C] leading-snug">
                    {selectedSpot.extraNotes}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

