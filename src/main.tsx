// Ensure window.fetch has both getter and setter across all execution contexts
if (typeof window !== 'undefined') {
  try {
    const _origFetch = window.fetch;
    const _boundFetch = typeof _origFetch === 'function' ? _origFetch.bind(window) : _origFetch;
    
    // Global fetch wrapper with timeout
    const fetchWithTimeout = async (url: RequestInfo | URL, options: RequestInit = {}) => {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 30000); // 30s timeout
      
      try {
        const response = await _boundFetch(url, { ...options, signal: controller.signal });
        clearTimeout(id);
        return response;
      } catch (error: any) {
        clearTimeout(id);
        if (error.name === 'AbortError') {
          throw new Error('Request timed out');
        }
        throw error;
      }
    };

    let currentFetch = fetchWithTimeout;
    const fetchDesc = {
      get() {
        return currentFetch;
      },
      set(fn: any) {
        currentFetch = fn;
      },
      configurable: true,
      enumerable: true
    };
    Object.defineProperty(window, 'fetch', fetchDesc);
    if (typeof Window !== 'undefined' && Window.prototype) {
      try {
        Object.defineProperty(Window.prototype, 'fetch', fetchDesc);
      } catch (_) {}
    }
  } catch (_) {}
}

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './i18n';
import { AppProvider } from './contexts/AppContext';
import { ErrorBoundary } from './ErrorBoundary';

// Suppress benign Recharts warning regarding -1 width/height during initial container mount/resize
const originalWarn = console.warn;
console.warn = (...args: any[]) => {
  if (
    args[0] &&
    typeof args[0] === 'string' &&
    args[0].includes('The width(-1) and height(-1) of chart should be greater than 0')
  ) {
    return;
  }
  originalWarn(...args);
};

const originalError = console.error;
console.error = (...args: any[]) => {
  if (
    args[0] &&
    typeof args[0] === 'string' &&
    args[0].includes('The width(-1) and height(-1) of chart should be greater than 0')
  ) {
    return;
  }
  originalError(...args);
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
    <AppProvider>
      <App />
    </AppProvider>
      </ErrorBoundary>
  </StrictMode>,
);
