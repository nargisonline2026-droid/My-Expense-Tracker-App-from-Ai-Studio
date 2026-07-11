import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface-50 dark:bg-surface-950 flex flex-col items-center justify-center p-6 text-center animate-fade-in select-none">
          <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-6 border-4 border-red-50 dark:border-red-900/10">
            <AlertTriangle className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="text-2xl font-black text-surface-900 dark:text-white mb-3">Something went wrong</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 max-w-sm mb-8">
            An unexpected error occurred. The application state has been safely preserved offline. 
          </p>
          
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 px-6 py-3 bg-primary dark:bg-blue-500 text-white font-bold rounded-xl active:scale-95 transition-transform"
          >
            <RefreshCcw size={18} />
            Reload App
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
