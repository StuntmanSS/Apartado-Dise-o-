import React from 'react';
import silCamaro34Front from '../../assets/images/sil_camaro_34_front_1797897169263.jpg';
import silCamaroFront from '../../assets/images/sil_camaro_front_1797897169815.jpg';
import silCamaroRear from '../../assets/images/sil_camaro_rear_1797897170290.jpg';
import silCamaroSide from '../../assets/images/sil_camaro_side_1797897171219.jpg';
import silCamaro34Rear from '../../assets/images/sil_camaro_34_rear_1797897171920.jpg';
import silCamaroDetail from '../../assets/images/sil_camaro_detail_1797897174360.jpg';
import silWheel from '../../assets/images/sil_wheel_1797897173038.jpg';
import silSpareWheel from '../../assets/images/sil_spare_wheel_1797897174184.jpg';
import silIntDashboard from '../../assets/images/sil_int_dashboard_1797897203314.jpg';
import silIntCluster from '../../assets/images/sil_int_cluster_1797897203255.jpg';
import silIntFrontSeats from '../../assets/images/sil_int_front_seats_1797897204090.jpg';
import silIntRearSeats from '../../assets/images/sil_int_rear_seats_1797897205564.jpg';
import silIntDoorPanel from '../../assets/images/sil_int_door_panel_1797897205231.jpg';
import silIntConsole from '../../assets/images/sil_int_console_1797897205721.jpg';
import silIntTrunk from '../../assets/images/sil_int_trunk_1797897206466.jpg';
import silIntHeadliner from '../../assets/images/sil_int_headliner_1797897207319.jpg';
import silIntDefects from '../../assets/images/sil_int_defects_1797897207042.jpg';
import silEngineBay from '../../assets/images/sil_engine_bay_1797897226435.jpg';
import silMechDetails from '../../assets/images/sil_mech_details_1797897227053.jpg';
import silMechLeaks from '../../assets/images/sil_mech_leaks_1797897226944.jpg';
import silMechParts from '../../assets/images/sil_mech_parts_1797897227744.jpg';
import silDocument from '../../assets/images/sil_document_1797897227852.jpg';
import silDamageScratch from '../../assets/images/sil_damage_scratch_1797938731770.jpg';
import silDamageDent from '../../assets/images/sil_damage_dent_1797938731528.jpg';
import silDamageRust from '../../assets/images/sil_damage_rust_1797939099985.jpg';
import silDamagePaint from '../../assets/images/sil_damage_paint_1797939099146.jpg';
import silDamageGlass from '../../assets/images/sil_damage_glass_1797939103441.jpg';
import silDamageBumper from '../../assets/images/sil_damage_bumper_1797939099661.jpg';

export type SilhouetteType =
  | 'camaro_34_front'
  | 'camaro_front'
  | 'camaro_rear'
  | 'camaro_left'
  | 'camaro_right'
  | 'camaro_34_rear'
  | 'camaro_detail'
  | 'camaro_damage'
  | 'damage_scratch'
  | 'damage_dent'
  | 'damage_rust'
  | 'damage_paint'
  | 'damage_glass'
  | 'damage_bumper'
  | 'wheel'
  | 'spare_wheel'
  | 'interior'
  | 'int_dashboard'
  | 'int_cluster'
  | 'int_front_seats'
  | 'int_rear_seats'
  | 'int_door_panel'
  | 'int_console'
  | 'int_trunk'
  | 'int_headliner'
  | 'int_defects'
  | 'engine_bay'
  | 'mech_details'
  | 'mech_leaks'
  | 'mech_parts'
  | 'document'
  | 'project_free';

interface CamaroSilhouetteProps {
  type: SilhouetteType;
  className?: string;
}

const SILHOUETTE_IMAGE_MAP: Record<SilhouetteType, string> = {
  camaro_34_front: silCamaro34Front,
  camaro_front: silCamaroFront,
  camaro_rear: silCamaroRear,
  camaro_left: silCamaroSide,
  camaro_right: silCamaroSide,
  camaro_34_rear: silCamaro34Rear,
  camaro_detail: silCamaroDetail,
  camaro_damage: silDamageScratch,
  damage_scratch: silDamageScratch,
  damage_dent: silDamageDent,
  damage_rust: silDamageRust,
  damage_paint: silDamagePaint,
  damage_glass: silDamageGlass,
  damage_bumper: silDamageBumper,
  wheel: silWheel,
  spare_wheel: silSpareWheel,
  interior: silIntDashboard,
  int_dashboard: silIntDashboard,
  int_cluster: silIntCluster,
  int_front_seats: silIntFrontSeats,
  int_rear_seats: silIntRearSeats,
  int_door_panel: silIntDoorPanel,
  int_console: silIntConsole,
  int_trunk: silIntTrunk,
  int_headliner: silIntHeadliner,
  int_defects: silIntDefects,
  engine_bay: silEngineBay,
  mech_details: silMechDetails,
  mech_leaks: silMechLeaks,
  mech_parts: silMechParts,
  document: silDocument,
  project_free: silCamaro34Front,
};

export const CamaroSilhouette: React.FC<CamaroSilhouetteProps> = ({
  type,
  className = 'w-32 h-20',
}) => {
  const src = SILHOUETTE_IMAGE_MAP[type] ?? silCamaro34Front;
  const flipHorizontal = type === 'camaro_right';

  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden rounded-lg bg-white ${className}`}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        className={`w-full h-full object-contain mix-blend-multiply select-none pointer-events-none ${
          flipHorizontal ? '-scale-x-100' : ''
        }`}
      />
    </div>
  );
};

interface CameraSilhouetteOverlayProps {
  type: SilhouetteType;
}

export const CameraSilhouetteOverlay: React.FC<CameraSilhouetteOverlayProps> = ({
  type,
}) => {
  const src = SILHOUETTE_IMAGE_MAP[type] ?? silCamaro34Front;
  const flipHorizontal = type === 'camaro_right';
  const isWheel = type === 'wheel' || type === 'spare_wheel';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center p-5 sm:p-7 select-none mix-blend-screen"
    >
      <img
        src={src}
        alt=""
        draggable={false}
        className={`${
          isWheel ? 'w-[62%] h-[62%]' : 'w-[88%] h-[82%]'
        } object-contain opacity-70 [filter:grayscale(1)_brightness(1.12)_contrast(1.85)_invert(1)_drop-shadow(0_0_6px_rgba(0,212,228,0.5))] ${
          flipHorizontal ? '-scale-x-100' : ''
        }`}
      />
    </div>
  );
};

