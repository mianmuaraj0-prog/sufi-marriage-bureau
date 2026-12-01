import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, errorMessage: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {hasError: true, errorMessage: error.message};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F5] text-[#10241C] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#7A1724]/25 rounded-2xl p-8 text-center shadow-sm">
            <h1 className="font-display text-3xl font-semibold text-[#0A2E22]">
              Something Went Wrong
            </h1>
            <p className="mt-3 text-sm text-[#10241C]/75 leading-relaxed">
              We encountered an unexpected error while loading this section. Please reload the page or contact Sufi Marriage Bureau on 0341-6313726.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-[46px] px-6 text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] rounded-xl cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
