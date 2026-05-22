import React from 'react';
import { useApp } from '../contexts/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, AlertCircle, Info, X, AlertTriangle } from 'lucide-react';

export function ToastContainer() {
  const { toasts, removeToast } = useApp();

  return (
    <div 
      id="toast-container" 
      className="fixed top-6 right-6 z-[200] flex flex-col gap-3 w-full max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          let Icon = Info;
          let iconColor = 'text-blue-500';
          let bgColor = 'bg-blue-50/95 border-blue-200/80 dark:bg-blue-950/90 dark:border-blue-900/50';
          
          if (toast.type === 'success') {
            Icon = CheckCircle;
            iconColor = 'text-emerald-500';
            bgColor = 'bg-emerald-50/95 border-emerald-200/80 dark:bg-emerald-950/90 dark:border-emerald-900/50';
          } else if (toast.type === 'error') {
            Icon = AlertCircle;
            iconColor = 'text-rose-500';
            bgColor = 'bg-rose-50/95 border-rose-200/80 dark:bg-rose-950/90 dark:border-rose-900/50';
          } else if (toast.type === 'warning') {
            Icon = AlertTriangle;
            iconColor = 'text-amber-500';
            bgColor = 'bg-amber-50/95 border-amber-200/80 dark:bg-amber-950/90 dark:border-amber-900/50';
          }

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, x: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 30, scale: 0.95, transition: { duration: 0.15 } }}
              className={`p-4 rounded-xl border flex items-start gap-3 shadow-xl pointer-events-auto select-none backdrop-blur-md ${bgColor}`}
            >
              <div className={`mt-0.5 shrink-0 ${iconColor}`}>
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                {toast.title && (
                  <h4 className="text-xs font-bold text-surface-900 dark:text-surface-100 tracking-tight mb-0.5">
                    {toast.title}
                  </h4>
                )}
                <p className="text-[11px] font-semibold text-surface-600 dark:text-surface-300 leading-normal break-words">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 transition-colors p-0.5 rounded-lg hover:bg-surface-200/50 dark:hover:bg-surface-800/50 shrink-0"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
