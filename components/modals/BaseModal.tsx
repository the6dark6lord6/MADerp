/**
 * BaseModal Component
 * 
 * Composant modal réutilisable pour tous les prompts contextuels
 */

'use client';

import { useEffect } from 'react';

interface BaseModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title: string;
  icon?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  closable?: boolean;
  overlay?: boolean;
}

export function BaseModal({
  isOpen,
  onClose,
  title,
  icon,
  children,
  size = 'md',
  closable = true,
  overlay = true,
}: BaseModalProps) {
  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    if (!isOpen || !closable) return;

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, closable, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      {overlay && (
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={closable ? onClose : undefined}
        />
      )}

      {/* Modal */}
      <div
        className={`
          relative bg-white rounded-2xl shadow-2xl
          ${sizeClasses[size]} w-full
          animate-in transition-all duration-200
        `}
        style={{
          animation: 'fade-in 0.2s ease-out, zoom-in 0.2s ease-out',
        }}
      >
        {/* Header */}
        <div className="flex items-start gap-3 p-6 pb-4 border-b border-slate-200">
          {icon && (
            <div className="flex-shrink-0 text-3xl">
              {icon}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-semibold text-slate-900">
              {title}
            </h2>
          </div>
          {closable && (
            <button
              onClick={onClose}
              className="flex-shrink-0 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors touch-manipulation"
              aria-label="Fermer"
              type="button"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
