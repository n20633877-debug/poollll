import { getAqiCategory } from '../utils/aqi';

export type RoomKey = 'bedroom' | 'kitchen' | 'living_room' | 'study_room';

export interface RoomGuide {
  title: string;
  subtitle: string;
  ventilationTip: (aqi: number | null) => string;
  purifierTip: string;
  dustAndSourceControl: string[];
  lowCostActions: string[];
}

export const ROOM_GUIDES: Record<RoomKey, RoomGuide> = {
  bedroom: {
    title: 'Bedroom Sanctuary',
    subtitle: 'Protect 7–9 hours of overnight recovery from infiltrated PM2.5.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 100
        ? `Outdoor AQI is ${Math.round(aqi)} (${getAqiCategory(aqi).label}). Keep bedroom windows closed overnight and seal gaps around window frames.`
        : 'When outdoor AQI drops below 75 with light breeze, air out the bedroom for 15–20 minutes midday before closing up for sleep.',
    purifierTip:
      'Place a true-HEPA (H13) purifier at least 30 cm away from walls and bed curtains; run on quiet sleep mode continuously during winter smog episodes.',
    dustAndSourceControl: [
      'Wash pillowcases and fitted sheets weekly in warm water to reduce settled particulate dust.',
      'Avoid burning scented candles, incense sticks, or plug-in air fresheners in sleeping quarters.',
      'Leave outdoor coats and smog-exposed shoes outside the bedroom.',
    ],
    lowCostActions: [
      'Place a rolled cotton towel or adhesive foam weatherstripping along drafty window sills.',
      'Damp-wipe bedside surfaces with a microfiber cloth instead of dry dusting.',
    ],
  },
  kitchen: {
    title: 'Kitchen & Cooking Zone',
    subtitle: 'Cooking oil fumes, gas burners, and charring spike indoor PM2.5 and NO2.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 150
        ? 'Run your ducted range hood during and 15 minutes after cooking; crack an interior hall window briefly rather than drawing heavy street smog straight onto food.'
        : 'Use the exhaust hood on high every time you sauté, fry, or boil on gas; cross-ventilate briefly right after cooking.',
    purifierTip:
      'Keep portable HEPA purifiers outside the immediate grease zone (adjacent hallway) so cooking oils do not clog fine HEPA pleats prematurely.',
    dustAndSourceControl: [
      'Switch on the range hood 2 minutes before igniting gas burners or heating cooking oil.',
      'Cook on back burners where range hoods capture NO2 and ultrafine droplets more effectively.',
      'Use lids on pots and prefer steaming, pressure-cooking, or induction kettles during smog alerts.',
    ],
    lowCostActions: [
      'Soak and degrease metal range-hood mesh filters monthly in hot soapy water so airflow stays strong.',
      'Keep an extra box fan aimed toward a brief crack in a kitchen vent window while frying.',
    ],
  },
  living_room: {
    title: 'Living Room & Shared Space',
    subtitle: 'Highest foot traffic, tracked-in dust, and shared daytime occupancy.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 100
        ? 'Delay broad window opening until afternoon dispersion lowers outdoor PM2.5; rely on recirculation + filtration during morning and evening rush hours.'
        : 'Open opposing windows for a short 10-minute cross-breeze when outdoor AQI is favorable.',
    purifierTip:
      'Size your purifier to achieve 4–5 air changes per hour (ACH) for open-plan living spaces, or pair two mid-size units at opposite ends.',
    dustAndSourceControl: [
      'Establish a strict shoes-off entryway mat so street dust and heavy metals stay at the door.',
      'Avoid dry sweeping; use a damp mop or HEPA-bagged vacuum twice a week.',
      'Eliminate indoor tobacco smoke, wood-burning fireplaces, and aerosol sprays.',
    ],
    lowCostActions: [
      'Build a DIY Corsi-Rosenthal box fan filter (4 MERV-13 furnace filters taped to a 20-inch box fan) for high-CADR emergency filtration.',
      'Use washable cotton throw covers on sofas during severe winter haze weeks.',
    ],
  },
  study_room: {
    title: "Children's Study Room",
    subtitle: 'Focused air hygiene for developing lungs during homework and reading.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 100
        ? 'Keep street-facing windows latched during school-return traffic; refresh air via an interior hallway door every hour so CO2 does not build up.'
        : 'Briefly open windows for 10 minutes between study blocks when outdoor air is clean.',
    purifierTip:
      'Position a quiet purifier near desk height (away from loose paper stacks) to maintain clean breathing air without distracting fan noise (< 38 dBA).',
    dustAndSourceControl: [
      'Store plush toys and extra paper clutter in closed bins so dust does not accumulate on open shelves.',
      'Keep craft glues, permanent markers, and solvent paints capped and used only near active exhaust.',
      'Wipe desks and keyboards weekly with a lightly dampened cloth.',
    ],
    lowCostActions: [
      'Place a single MERV-13 filter behind a quiet desk box fan during peak smog weeks if a commercial HEPA unit is unavailable.',
      'Keep indoor houseplants tidy and free of standing water/mold in potting soil.',
    ],
  },
};

/**
 * Computes minimum recommended HEPA CADR (m³/h and CFM) targeting ~4.8 ACH.
 */
export function calculateRecommendedCadr(
  lengthM: number,
  widthM: number,
  heightM: number
): { volumeM3: number; cadrM3h: number; cadrCfm: number } {
  const safeL = Math.max(1, Number.isFinite(lengthM) ? lengthM : 1);
  const safeW = Math.max(1, Number.isFinite(widthM) ? widthM : 1);
  const safeH = Math.max(2, Number.isFinite(heightM) ? heightM : 2.4);
  const volumeM3 = Number((safeL * safeW * safeH).toFixed(1));
  const cadrM3h = Math.round(volumeM3 * 4.8);
  const cadrCfm = Math.round(cadrM3h / 1.699);
  return { volumeM3, cadrM3h, cadrCfm };
}
