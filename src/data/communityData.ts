export interface CommunityChallenge {
  id: string;
  title: string;
  category: 'School Routes' | 'Winter Smog' | 'Home Habits' | 'Family Activities';
  description: string;
  sampleParticipants: number;
  targetAction: string;
}

export interface EducationalGuide {
  title: string;
  category: string;
  summary: string;
}

export const SAMPLE_CHALLENGES: CommunityChallenge[] = [
  {
    id: 'ch-idle-free',
    title: 'Idle-Free School Drop-Off Week',
    category: 'School Routes',
    description:
      'Turn off vehicle engines when waiting more than 30 seconds outside school gates, or park two blocks away and walk the last 400 meters.',
    sampleParticipants: 342,
    targetAction: '5 school runs idle-free this week',
  },
  {
    id: 'ch-smog-vent',
    title: 'Smart Midday Ventilation Habit',
    category: 'Winter Smog',
    description:
      'Coordinate neighborhood window airing only during lower-AQI afternoon dispersion windows instead of morning rush hour.',
    sampleParticipants: 218,
    targetAction: 'Check hourly AQI before airing rooms',
  },
  {
    id: 'ch-smoke-free',
    title: 'Zero Indoor Smoke & Fragrance Challenge',
    category: 'Home Habits',
    description:
      'Pause indoor incense, scented candles, and unnecessary sprays during winter inversion advisories to lower indoor PM2.5 spikes.',
    sampleParticipants: 405,
    targetAction: '7 smoke-free indoor evenings',
  },
  {
    id: 'ch-transit-sunday',
    title: 'Car-Free Family Transit Weekend',
    category: 'Family Activities',
    description:
      'Replace one weekend car errand with a metro, tram, or bicycle trip to parks or local markets.',
    sampleParticipants: 289,
    targetAction: '1 car-free weekend outing',
  },
];

export const EDUCATIONAL_GUIDES: EducationalGuide[] = [
  {
    title: 'Understanding PM2.5 vs. PM10 During Winter Inversions',
    category: 'Winter Smog',
    summary:
      'PM2.5 particles (under 2.5 micrometers) penetrate deep into alveoli and spike on cold, windless mornings when warm air aloft traps surface pollution.',
  },
  {
    title: 'Why Side Streets Lower Commuter NO2 Exposure',
    category: 'School Routes',
    summary:
      'Walking or cycling just one parallel block away from heavy diesel corridors can substantially cut direct nitrogen dioxide and black-carbon inhalation.',
  },
  {
    title: 'Indoor Cooking & Exhaust Hygiene for Families',
    category: 'Home Habits',
    summary:
      'Running a ducted range hood during high-heat frying prevents indoor PM2.5 surges that often exceed outdoor haze levels inside sealed kitchens.',
  },
];
