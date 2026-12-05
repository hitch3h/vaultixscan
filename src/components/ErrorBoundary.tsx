import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080d18] text-[#edf3ff] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-lg border border-[#633044] bg-[#101827] p-6 space-y-4">
            <div className="text-sm font-semibold text-[#ff6f7d]">
              VAULTIX — Interface Recovery
            </div>
            <p className="text-xs text-[#91a2bd] leading-relaxed">
              An unexpected rendering error occurred. Reload to restore the workspace.
            </p>
            <div className="p-3 rounded-md bg-[#080d18] border border-[#223149] font-mono text-[11px] text-[#d7e2f2] break-all">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-[#35d5e8] text-[#080d18] hover:bg-[#5ce0f0] cursor-pointer"
            >
              Reload Interface
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
