import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering issue occurred.',
    };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled cleanly via fallback UI without leaking internals
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="max-w-xl mx-auto my-16 rounded-xl border border-[#E65B55]/40 bg-white dark:bg-[#15201C] p-6 text-center space-y-4"
        >
          <AlertTriangle aria-hidden="true" className="w-8 h-8 text-[#E65B55] mx-auto" />
          <h2 className="font-display font-semibold text-xl text-[#18231F] dark:text-[#EDF3F0]">
            Something went wrong displaying this view
          </h2>
          <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset?.();
            }}
            className="px-4 py-2 rounded-lg bg-[#123D32] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#184E40]"
          >
            <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
