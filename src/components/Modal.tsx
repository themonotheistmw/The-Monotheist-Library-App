import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  variant?: 'center' | 'sheet';
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  variant = 'center',
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        variant === 'sheet' ? 'items-end sm:items-center' : 'items-center'
      } justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] animate-sheet-up max-h-[88vh] flex flex-col ${
          variant === 'sheet' ? 'rounded-t-3xl sm:rounded-2xl' : 'rounded-2xl mx-3 sm:mx-0'
        }`}
      >
        {variant === 'sheet' && (
          <div className="sm:hidden flex justify-center pt-2.5 pb-1">
            <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" aria-hidden="true" />
          </div>
        )}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--border-hairline)] shrink-0">
          <h2 className="font-reading-en text-lg font-semibold leading-tight truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
