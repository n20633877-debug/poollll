import { useState } from 'react';
import { AlertCircle, Loader2, Send, Trash2 } from 'lucide-react';
import { AssistantContextSidebar } from '../components/AssistantContextSidebar';
import { AssistantMessageBubble } from '../components/AssistantMessageBubble';
import { sendAiChat } from '../services/api';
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

/**
 * Conversational BreatheWise AI advisor workspace grounded in live Open-Meteo telemetry.
 */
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
        <AssistantContextSidebar
          location={location}
          airQuality={airQuality}
          profile={profile}
          onUpdateProfile={onUpdateProfile}
        />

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
                <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div
            aria-live="polite"
            aria-label="Conversation transcript"
            className="flex-1 p-6 space-y-6 overflow-y-auto max-h-[580px]"
          >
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
                <AssistantMessageBubble key={msg.id} message={msg} />
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2.5 text-sm text-[#4A5C54] dark:text-[#A9BCB3]">
                <Loader2 className="w-4 h-4 animate-spin text-[#16A36A]" aria-hidden="true" />
                <span>Analyzing live Open-Meteo data for {location.name}...</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-[#E65B55]/40 bg-[#E65B55]/10 p-3 text-xs text-[#9E2A25] dark:text-[#FCA5A5] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>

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
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Ask AI</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
