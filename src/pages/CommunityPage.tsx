import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Info,
  Search,
  Users,
} from 'lucide-react';
import {
  type CommunityChallenge,
  EDUCATIONAL_GUIDES,
  SAMPLE_CHALLENGES,
} from '../data/communityData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { GeoLocation } from '../types/breathewise';

interface CommunityPageProps {
  location: GeoLocation;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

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
          <Info className="w-4 h-4 text-[#F4B942] shrink-0" aria-hidden="true" />
          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
            Sample demonstration data: participant counts below illustrate community
            challenge participation rather than live municipal feeds.
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Community challenge categories"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]"
        >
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
              role="tab"
              aria-selected={categoryFilter === cat}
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
          <Search className="w-4 h-4 text-[#5E7068] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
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

      {visibleChallenges.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#C7D8CE] dark:border-[#2A3E36] bg-white dark:bg-[#15201C] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#18231F] dark:text-[#EDF3F0]">
            No challenges match your filter
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('All');
              setSearchQuery('');
            }}
            className="text-xs font-semibold text-[#16A36A] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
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
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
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
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Joined</span>
                      </>
                    ) : (
                      <>
                        <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Join Challenge</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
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
