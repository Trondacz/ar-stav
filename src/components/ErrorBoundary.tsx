import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Neočekávaná chyba aplikace.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F6F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DDE2E8] p-8">
            <h1 className="text-xl font-semibold text-[#11161B] mb-2">
              Něco se pokazilo
            </h1>
            <p className="text-sm text-[#475569] mb-6 leading-relaxed">
              Při zobrazení stránky nastala technická chyba. Zkuste stránku obnovit.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#11161B] text-white hover:bg-[#232D36] transition-colors"
            >
              Obnovit stránku
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
