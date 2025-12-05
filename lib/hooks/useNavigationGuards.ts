'use client';

import { useEffect } from 'react';

interface NavigationGuardOptions {
  isDirty: boolean;
  hasActiveUploads?: boolean;
  captureOpen?: boolean;
  message?: string;
}

/**
 * Navigation guards to reduce accidental loss of in-progress work.
 * - beforeunload when form is dirty or uploads are active
 * - popstate lock when a full-screen capture is open
 */
export function useNavigationGuards({
  isDirty,
  hasActiveUploads = false,
  captureOpen = false,
  message = 'Des changements ne sont pas encore sauvegardes.',
}: NavigationGuardOptions) {
  // beforeunload guard
  useEffect(() => {
    if (!isDirty && !hasActiveUploads) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = message;
      return message;
    };

    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasActiveUploads, isDirty, message]);

  // Temporary popstate lock while capture overlay is mounted
  useEffect(() => {
    if (!captureOpen) return;
    const handlePopState = (event: PopStateEvent) => {
      event.preventDefault();
      window.history.pushState({ capture: true }, '', window.location.href);
    };

    window.history.pushState({ capture: true }, '', window.location.href);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [captureOpen]);
}
