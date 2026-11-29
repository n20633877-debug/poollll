import { CheckCircle2, ShieldAlert } from 'lucide-react';
import type { AiChatMessage } from '../types/breathewise';

interface AssistantMessageBubbleProps {
  message: AiChatMessage;
}

/**
 * Renders a user prompt bubble or a structured BreatheWise AI environmental response card.
 */
export function AssistantMessageBubble({ message }: AssistantMessageBubbleProps) {
  return (
    <div
      className={`flex flex-col ${
        message.role === 'user' ? 'items-end' : 'items-start'
      }`}
    >
      {message.role === 'user' ? (
        <div className="max-w-xl rounded-xl bg-[#123D32] text-white px-4 py-3 text-sm leading-relaxed">
          {message.text}
        </div>
      ) : (
        <div className="w-full rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101916] p-5 space-y-4">
          {message.structured && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4ECE7] dark:border-[#22322C]">
              <div className="inline-flex items-center gap-2 text-xs font-semibold">
                {message.structured.riskLevel === 'Low' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
                ) : (
                  <ShieldAlert
                    aria-hidden="true"
                    className={`w-4 h-4 ${
                      message.structured.riskLevel === 'Severe' ||
                      message.structured.riskLevel === 'High'
                        ? 'text-[#E65B55]'
                        : 'text-[#F4B942]'
                    }`}
                  />
                )}
                <span>Exposure Risk: {message.structured.riskLevel}</span>
              </div>
              <span className="text-xs text-[#5E7068] dark:text-[#91A49B]">
                Focus: {message.structured.keyPollutantFocus}
              </span>
            </div>
          )}

          <p className="text-sm text-[#18231F] dark:text-[#EDF3F0] leading-relaxed whitespace-pre-line">
            {message.text}
          </p>

          {message.structured && message.structured.actionSteps.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <div className="text-xs font-semibold text-[#123D32] dark:text-[#8CE0B4]">
                Recommended Steps
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {message.structured.actionSteps.map((step, idx) => (
                  <div
                    key={`${message.id}-step-${idx}`}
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

          {message.structured?.precautionaryNote && (
            <div className="text-xs text-[#5E7068] dark:text-[#91A49B] pt-2 border-t border-[#E4ECE7] dark:border-[#22322C]">
              {message.structured.precautionaryNote}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
