import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { sendAiChat } from '../services/api';
import { getAqiCategory } from '../utils/aqi';
import type {
  AiChatMessage,
  AirQualityPayload,
  GeoLocation,
  HouseholdProfile,
} from '../types/breathewise';

interface AiAssistantPageProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
  onUpdateProfile: (updater: (prev: HouseholdProfile) => HouseholdProfile) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const SUGGESTED_QUESTIONS = [
  'Is it safe to go outside today?',
  'When should my children play outdoors?',
  'What should I do during severe smog?',
  "How can I improve my bedroom's air quality?",
  'Should I use an air purifier?',
  'How can I reduce my daily pollution exposure?',
  'What is the best low-emission commute for me?',
];

export function AiAssistantPage({
  location,
  airQuality,
  profile,
  onUpdateProfile,
  onNotify,
}: AiAssistantPageProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const category = getAqiCategory(airQuality?.current.usAqi ?? null);

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setError(null);
    setSending(true);

    try {
      const reply = await sendAiChat({
        question: trimmed,
        history: messages.map((m) => ({ role: m.role, text: m.text })),
        location,
        airQuality,
        profile,
      });

      const assistantMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: reply.answer,
        structured: reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to reach BreatheWise AI.';
      setError(msg);
      onNotify(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Context & Household Panel */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[#16A36A] mb-1">
              <Bot className="w-4 h-4" />
              <span>BreatheWise AI · Gemini Advisor</span>
            </div>
            <h1 className="font-display font-bold text-2xl text-[#18231F] dark:text-[#EDF3F0]">
              Personal Environmental Advisor
            </h1>
            <p className="text-xs text-[#4A5C54] dark:text-[#A9BCB3] mt-1.5 leading-relaxed">
              Every answer is grounded strictly in live Open-Meteo readings for{' '}
              {location.name} and your household profile below.
            </p>

            {/* Live Air Context Summary */}
            <div className="mt-5 pt-4 border-t border-[#E6EEE9] dark:border-[#22322C] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#5E7068] dark:text-[#91A49B] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#16A36A]" />
                  <span>Location</span>
                </span>
                <span className="font-semibold text-[#18231F] dark:text-[#EDF3F0]">
                  {location.name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5E7068] dark:text-[#91A49B]">Live US AQI</span>
                <span className="font-mono-tabular font-semibold">
                  {airQuality?.current.usAqi !== null &&
                  airQuality?.current.usAqi !== undefined
                    ? `${Math.round(airQuality.current.usAqi)} (${category.shortLabel})`
                    : 'Unavailable'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5E7068] dark:text-[#91A49B]">PM2.5 / NO2</span>
                <span className="font-mono-tabular">
                  {airQuality?.current.pm25 !== null &&
                  airQuality?.current.pm25 !== undefined
                    ? `${airQuality.current.pm25.toFixed(1)}`
                    : 'N/A'}{' '}
                  /{' '}
                  {airQuality?.current.no2 !== null &&
                  airQuality?.current.no2 !== undefined
                    ? `${airQuality.current.no2.toFixed(1)} µg/m³`
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Household Profile Controls */}
          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4">
            <h2 className="font-display font-semibold text-base text-[#18231F] dark:text-[#EDF3F0]">
              Household Context
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="text-[#5E7068] dark:text-[#91A49B]">
                  Household size
                </span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={profile.householdSize}
                  onChange={(e) =>
                    onUpdateProfile((prev) => ({
                      ...prev,
                      householdSize: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
                />
              </label>

              <label className="block text-xs">
                <span className="text-[#5E7068] dark:text-[#91A49B]">
                  Sensitivity
                </span>
                <select
                  value={profile.respiratorySensitivity}
                  onChange={(e) =>
                    onUpdateProfile((prev) => ({
                      ...prev,
                      respiratorySensitivity:
                        e.target.value === 'elevated' ? 'elevated' : 'standard',
                    }))
                  }
                  className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
                >
                  <option value="standard">Standard</option>
                  <option value="elevated">Elevated caution</option>
                </select>
              </label>
            </div>

            <label className="block text-xs">
              <span className="text-[#5E7068] dark:text-[#91A49B]">
                Preferred commute
              </span>
              <select
                value={profile.transportMode}
                onChange={(e) =>
                  onUpdateProfile((prev) => ({
                    ...prev,
                    transportMode: e.target.value as HouseholdProfile['transportMode'],
                  }))
                }
                className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
              >
                <option value="public_transit">Public transit (metro / bus)</option>
                <option value="walking">Walking</option>
                <option value="cycling">Cycling</option>
                <option value="hybrid_carpool">Carpool / hybrid</option>
                <option value="car_solo">Solo car</option>
              </select>
            </label>

            <div className="flex flex-col gap-2 pt-1 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.hasChildren}
                  onChange={(e) =>
                    onUpdateProfile((prev) => ({
                      ...prev,
                      hasChildren: e.target.checked,
                    }))
                  }
                  className="rounded border-[#D4E0D9] text-[#16A36A] focus:ring-[#16A36A]"
                />
                <span>Children in household</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.hasOlderAdults}
                  onChange={(e) =>
                    onUpdateProfile((prev) => ({
                      ...prev,
                      hasOlderAdults: e.target.checked,
                    }))
                  }
                  className="rounded border-[#D4E0D9] text-[#16A36A] focus:ring-[#16A36A]"
                />
                <span>Older adults in household</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Right Conversation Workspace */}
        <section className="lg:col-span-8 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] flex flex-col min-h-[620px]">
          <div className="px-6 py-4 border-b border-[#E6EEE9] dark:border-[#22322C] flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-semibold text-base text-[#18231F] dark:text-[#EDF3F0]">
                Ask BreatheWise AI
              </h2>
              <p className="text-xs text-[#5E7068] dark:text-[#91A49B]">
                General environmental guidance only — not medical advice.
              </p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                className="px-3 py-1.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#EEF4F0] dark:hover:bg-[#1D2D27] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Messages / Empty State */}
          <div className="flex-1 p-6 space-y-6 overflow-y-auto max-h-[580px]">
            {messages.length === 0 ? (
              <div className="py-4 space-y-5">
                <div>
                  <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
                    Ask about today’s air in {location.name}
                  </h3>
                  <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
                    Select a common family question below or type your own scenario.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void submitQuestion(q)}
                      disabled={sending}
                      className="text-left p-3.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:border-[#16A36A] hover:bg-[#E9F7EF]/60 dark:hover:bg-[#1A2B24] text-sm text-[#18231F] dark:text-[#EDF3F0] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-xl rounded-xl bg-[#123D32] text-white px-4 py-3 text-sm leading-relaxed">
                      {msg.text}
                    </div>
                  ) : (
                    <div className="w-full rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101916] p-5 space-y-4">
                      {msg.structured && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4ECE7] dark:border-[#22322C]">
                          <div className="inline-flex items-center gap-2 text-xs font-semibold">
                            {msg.structured.riskLevel === 'Low' ? (
                              <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
                            ) : (
                              <ShieldAlert
                                className={`w-4 h-4 ${
                                  msg.structured.riskLevel === 'Severe' ||
                                  msg.structured.riskLevel === 'High'
                                    ? 'text-[#E65B55]'
                                    : 'text-[#F4B942]'
                                }`}
                              />
                            )}
                            <span>Exposure Risk: {msg.structured.riskLevel}</span>
                          </div>
                          <span className="text-xs text-[#5E7068] dark:text-[#91A49B]">
                            Focus: {msg.structured.keyPollutantFocus}
                          </span>
                        </div>
                      )}

                      <p className="text-sm text-[#18231F] dark:text-[#EDF3F0] leading-relaxed whitespace-pre-line">
                        {msg.text}
                      </p>

                      {msg.structured && msg.structured.actionSteps.length > 0 && (
                        <div className="space-y-2.5 pt-2">
                          <div className="text-xs font-semibold text-[#123D32] dark:text-[#8CE0B4]">
                            Recommended Steps
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {msg.structured.actionSteps.map((step, idx) => (
                              <div
                                key={`${msg.id}-step-${idx}`}
                                className="rounded-lg border border-[#DCE6E0] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-3.5"
                              >
                                <div className="text-xs font-semibold text-[#18231F] dark:text-[#EDF3F0] mb-1">
                                  {idx + 1}. {step.title}
                                </div>
                                <p className="text-xs text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed mb-2">
                                  {step.detail}
                                </p>
                                <div className="text-[11px] font-medium text-[#16A36A]">
                                  Impact: {step.impact}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.structured?.precautionaryNote && (
                        <div className="text-xs text-[#5E7068] dark:text-[#91A49B] pt-2 border-t border-[#E4ECE7] dark:border-[#22322C]">
                          {msg.structured.precautionaryNote}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2.5 text-sm text-[#4A5C54] dark:text-[#A9BCB3]">
                <Loader2 className="w-4 h-4 animate-spin text-[#16A36A]" />
                <span>Analyzing live Open-Meteo data for {location.name}...</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-[#E65B55]/40 bg-[#E65B55]/10 p-3 text-xs text-[#9E2A25] dark:text-[#FCA5A5] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuestion(input);
            }}
            className="p-4 border-t border-[#E6EEE9] dark:border-[#22322C] flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask BreatheWise AI about ${location.name}...`}
              aria-label="Ask BreatheWise AI a question"
              className="flex-1 h-11 px-4 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101916] text-sm text-[#18231F] dark:text-[#EDF3F0] placeholder:text-[#6B7E75] focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length < 2}
              className="h-11 px-5 rounded-lg bg-[#16A36A] hover:bg-[#148F5D] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Ask AI</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
