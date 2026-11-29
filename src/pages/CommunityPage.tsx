import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Info,
  Search,
  Users,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { GeoLocation } from '../types/breathewise';

interface CommunityPageProps {
  location: GeoLocation;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

interface CommunityChallenge {
  id: string;
  title: string;
  category: 'School Routes' | 'Winter Smog' | 'Home Habits' | 'Family Activities';
  description: string;
  sampleParticipants: number;
  targetAction: string;
}

const SAMPLE_CHALLENGES: CommunityChallenge[] = [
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

const EDUCATIONAL_GUIDES = [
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

export function CommunityPage({ location, onNotify }: CommunityPageProps) {
  const [joinedIds, setJoinedIds] = useLocalStorage<string[]>(
    'breathewise_community_joined_v1',
    ['ch-idle-free']
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const toggleJoin = (challenge: CommunityChallenge) => {
    const already = joinedIds.includes(challenge.id);
    setJoinedIds((prev) =>
      already ? prev.filter((id) => id !== challenge.id) : [...prev, challenge.id]
    );
    onNotify(
      already
        ? `Left "${challenge.title}".`
        : `Joined "${challenge.title}"!`,
      already ? 'info' : 'success'
    );
  };

  const visibleChallenges = SAMPLE_CHALLENGES.filter((item) => {
    const matchesCategory =
      categoryFilter === 'All' || item.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#D9E3DD] dark:border-[#23332D]">
        <div>
          <div className="text-xs font-medium text-[#16A36A] mb-1">
            Community Pollution Awareness · {location.name}
          </div>
          <h1 className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight">
            Neighborhood Challenges &amp; Clean-Air Education
          </h1>
          <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
            Practical family activities, local pollution-prevention tips, and shared
            sustainability habits.
          </p>
        </div>

        <div className="rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] px-4 py-2.5 text-xs flex items-center gap-2 max-w-md">
          <Info className="w-4 h-4 text-[#F4B942] shrink-0" />
          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
            Sample demonstration data: participant counts below illustrate community
            challenge participation rather than live municipal feeds.
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]">
          {[
            'All',
            'School Routes',
            'Winter Smog',
            'Home Habits',
            'Family Activities',
          ].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                  : 'text-[#4A5C54] dark:text-[#9CB0A6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#5E7068] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter challenges..."
            aria-label="Filter community challenges"
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] text-xs"
          />
        </div>
      </div>

      {/* Challenges Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleChallenges.map((challenge) => {
          const joined = joinedIds.includes(challenge.id);
          const count = challenge.sampleParticipants + (joined ? 1 : 0);

          return (
            <div
              key={challenge.id}
              className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#5E7068] dark:text-[#91A49B] mb-2">
                  <span className="font-medium text-[#16A36A]">
                    {challenge.category}
                  </span>
                  <span className="font-mono-tabular inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    <span>{count} demo households</span>
                  </span>
                </div>
                <h2 className="font-display font-semibold text-xl text-[#18231F] dark:text-[#EDF3F0] mb-2">
                  {challenge.title}
                </h2>
                <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed mb-4">
                  {challenge.description}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E6EEE9] dark:border-[#22322C] flex items-center justify-between gap-3">
                <span className="text-xs text-[#354840] dark:text-[#C8D7CF]">
                  Goal: {challenge.targetAction}
                </span>
                <button
                  type="button"
                  onClick={() => toggleJoin(challenge)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    joined
                      ? 'bg-[#E9F7EF] dark:bg-[#16A36A]/20 text-[#123D32] dark:text-[#8CE0B4] border border-[#16A36A]/40'
                      : 'bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] text-white'
                  }`}
                >
                  {joined ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Joined</span>
                    </>
                  ) : (
                    <>
                      <Compass className="w-3.5 h-3.5" />
                      <span>Join Challenge</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Educational Guides */}
      <section className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-4 h-4 text-[#16A36A]" />
          <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
            Family Environmental Literacy Guides
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-[#E6EEE9] dark:divide-[#22322C]">
          {EDUCATIONAL_GUIDES.map((guide, i) => (
            <div key={i} className={i > 0 ? 'pt-4 md:pt-0 md:pl-6' : ''}>
              <div className="text-xs font-medium text-[#16A36A] mb-1">
                {guide.category}
              </div>
              <h3 className="font-display font-semibold text-base text-[#18231F] dark:text-[#EDF3F0] mb-2">
                {guide.title}
              </h3>
              <p className="text-xs text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
                {guide.summary}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
