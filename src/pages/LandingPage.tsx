import { ArrowRight, Bot } from 'lucide-react';
import { LandingLivePreviewCard } from '../components/LandingLivePreviewCard';
import { LandingSolutionSection } from '../components/LandingSolutionSection';
import { ParticleField } from '../components/ParticleField';
import { PROBLEM_CARDS } from '../data/landingContent';
import { PRESET_CITIES } from '../hooks/useAirQuality';
import type { AirQualityPayload, AppView, GeoLocation } from '../types/breathewise';

interface LandingPageProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  loading: boolean;
  onSelectLocation: (loc: GeoLocation) => void;
  onRefresh: () => void;
  onNavigate: (view: AppView) => void;
}

/**
 * Landing page featuring live AQI preview, problem framing, and BreatheWise capabilities.
 */
export function LandingPage({
  location,
  airQuality,
  loading,
  onSelectLocation,
  onRefresh,
  onNavigate,
}: LandingPageProps) {
  return (
    <div className="w-full">
      <section className="relative overflow-hidden bg-[#123D32] text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-[#123D32] via-[#173E34] to-[#0E241E]">
          <img
            src="/src/assets/images/hero_urban_air_transition_1795943269232.jpg"
            alt="Modern city skyline transitioning from winter morning haze into tree-lined clean urban parkland"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D1A16]/92 via-[#0F241E]/78 to-[#0D1A16]/60" />
          <ParticleField />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#A7E6C5] mb-4">
                <span>BreatheWise Urban Air Intelligence</span>
                <span aria-hidden="true">·</span>
                <span>Open-Meteo + Gemini AI</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.06] mb-5"
                style={{
                  fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)',
                  textWrap: 'balance',
                }}
              >
                Breathe Better. Live Smarter.
              </h1>

              <p className="text-base sm:text-lg text-[#D7E6DF] max-w-2xl leading-relaxed mb-8">
                Navigate severe winter smog and urban pollution with live Open-Meteo
                monitoring, a grounded Gemini AI advisor, low-emission family
                schedules, and practical indoor air protection.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mb-8">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="h-11 px-6 rounded-lg bg-[#16A36A] hover:bg-[#138A59] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Check My Air Quality</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="h-11 px-6 rounded-lg border border-white/30 bg-white/10 hover:bg-white/18 text-white font-medium text-sm inline-flex items-center gap-2 backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Bot className="w-4 h-4" aria-hidden="true" />
                  <span>Explore AI Assistant</span>
                </button>
              </div>

              <div className="pt-5 border-t border-white/15">
                <div className="text-xs text-[#B4CCC0] mb-2">
                  Preview live readings for major urban corridors:
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRESET_CITIES.map((city) => {
                    const active = city.id === location.id;
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => onSelectLocation(city)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-[#123D32]'
                            : 'bg-white/10 text-[#E3EFE9] hover:bg-white/20'
                        }`}
                      >
                        {city.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <LandingLivePreviewCard
              location={location}
              airQuality={airQuality}
              loading={loading}
              onRefresh={onRefresh}
              onNavigate={onNavigate}
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-10">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#16A36A] mb-2">
              Why Urban Air Needs Active Family Planning
            </p>
            <h2
              className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Generic AQI numbers don’t tell a family how to live through winter smog.
            </h2>
          </div>
          <div className="lg:col-span-7">
            <p className="text-base text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
              During temperature inversions, fine particulates and combustion gases
              accumulate near street level for days. Families are left guessing when
              children can safely play outside, whether opening a bedroom window helps
              or hurts, and which commute routes minimize exposure.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-[#D9E3DD] dark:border-[#23332D]">
          {PROBLEM_CARDS.map((card, idx) => (
            <div
              key={card.code}
              className={`py-6 border-b lg:border-b-0 border-[#D9E3DD] dark:border-[#23332D] ${
                idx === 0
                  ? 'lg:pr-6 lg:border-r'
                  : idx === PROBLEM_CARDS.length - 1
                    ? 'lg:pl-6'
                    : 'lg:px-6 lg:border-r'
              }`}
            >
              <div className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B] mb-2">
                {card.code}
              </div>
              <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-2">
                {card.title}
              </h3>
              <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
                {card.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <LandingSolutionSection location={location} onNavigate={onNavigate} />
    </div>
  );
}
