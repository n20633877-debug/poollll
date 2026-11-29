export interface ProblemCardItem {
  code: string;
  title: string;
  description: string;
}

export const PROBLEM_CARDS: ProblemCardItem[] = [
  {
    code: '01 · Winter Smog & PM2.5',
    title: 'Fine Particulate Inversions',
    description:
      'Cold, calm mornings trap PM2.5 particulates from heating, industry, and regional haze close to breathing height.',
  },
  {
    code: '02 · Urban Traffic Emissions',
    title: 'Rush-Hour NO2 Corridors',
    description:
      'School drop-offs and congested arterials spike nitrogen dioxide and carbon monoxide right when commuters are outdoors.',
  },
  {
    code: '03 · Indoor Accumulation',
    title: 'Sealing Without Filtration',
    description:
      'Closing windows blocks outdoor smog but traps cooking aerosols, dust, and incense unless ventilation timing and filtration work together.',
  },
  {
    code: '04 · Guidance Gap',
    title: 'One-Size-Fits-All Alerts',
    description:
      'Raw weather widgets lack personalized context for households with young children, school timings, and daily transit choices.',
  },
];
