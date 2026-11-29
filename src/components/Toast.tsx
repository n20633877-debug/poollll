import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info;
        const accentClass =
          toast.tone === 'success'
            ? 'text-[#16A36A]'
            : toast.tone === 'error'
              ? 'text-[#E65B55]'
              : 'text-[#123D32] dark:text-[#6EE7B7]';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-lg border border-[#D7E2DC] dark:border-[#24352E] bg-white dark:bg-[#15201C] px-4 py-3 shadow-lg text-sm text-[#18231F] dark:text-[#EDF3F0]"
          >
            <Icon aria-hidden="true" className={`w-4 h-4 mt-0.5 shrink-0 ${accentClass}`} />
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A36A]"
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
