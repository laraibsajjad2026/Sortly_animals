import React from 'react';
import { AlertCircle, Check, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-[385px] flex-col gap-2.5 sm:bottom-6 sm:right-6"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.tone === 'success';
        const isError = toast.tone === 'error';

        return (
          <div
            key={toast.id}
            role="status"
            className="animate-toast-enter pointer-events-auto relative overflow-hidden rounded-[14px] border border-[#DCE2D8] bg-[#FFFFFF] shadow-[0_12px_28px_-14px_rgba(22,48,38,0.28)]"
          >
            <div className="flex items-start gap-3 px-4 py-3.5">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[7px] ${
                  isSuccess
                    ? 'bg-[#E9F0EC] text-[#1F4A3A]'
                    : isError
                      ? 'bg-[#FBF1F0] text-[#9B3028]'
                      : 'bg-[#E8EDE4] text-[#485950]'
                }`}
              >
                {isSuccess ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                ) : isError ? (
                  <AlertCircle className="h-3.5 w-3.5" strokeWidth={2} />
                ) : (
                  <Info className="h-3.5 w-3.5" strokeWidth={2} />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold leading-[1.35] text-[#14211B]">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 truncate text-[12.5px] leading-[1.45] text-[#485950]">
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-[#6C7D73] transition-colors duration-150 hover:bg-[#E8EDE4] hover:text-[#14211B]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.85} />
              </button>
            </div>

            <div className="h-[2.5px] w-full bg-[#E8EDE4]">
              <div
                style={{ animationDuration: `${toast.durationMs}ms` }}
                className={`animate-toast-progress h-full w-full ${
                  isSuccess
                    ? 'bg-[#1F4A3A]'
                    : isError
                      ? 'bg-[#9B3028]'
                      : 'bg-[#7A9182]'
                }`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
