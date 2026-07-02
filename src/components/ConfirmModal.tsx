import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  isDestructive = true
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 bg-surface-900/60 dark:bg-black/60 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-white dark:bg-surface-900 rounded-3xl shadow-2xl z-[101] overflow-hidden p-6"
          >
            <div className="flex flex-col items-center text-center">
              <div className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center mb-4",
                isDestructive ? "bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400" : "bg-blue-50 text-blue-500 dark:bg-blue-500/10 dark:text-blue-400"
              )}>
                {isDestructive ? <Trash2 size={32} strokeWidth={1.5} /> : <AlertTriangle size={32} strokeWidth={1.5} />}
              </div>
              
              <h2 className="text-xl font-bold text-surface-900 dark:text-white mb-2">{title}</h2>
              <p className="text-sm text-surface-500 dark:text-surface-400 mb-6">{message}</p>
              
              <div className="flex gap-3 w-full">
                <button
                  onClick={onCancel}
                  className="flex-1 py-3 px-4 rounded-xl text-sm font-bold text-surface-700 bg-surface-100 hover:bg-surface-200 dark:text-surface-300 dark:bg-surface-800 dark:hover:bg-surface-700 transition-colors"
                >
                  {cancelText}
                </button>
                <button
                  onClick={() => {
                    onConfirm();
                    onCancel();
                  }}
                  className={cn(
                    "flex-1 py-3 px-4 rounded-xl text-sm font-bold text-white transition-colors",
                    isDestructive ? "bg-red-500 hover:bg-red-600" : "bg-blue-600 hover:bg-blue-700"
                  )}
                >
                  {confirmText}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
