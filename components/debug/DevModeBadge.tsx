'use client';

/**
 * DevModeBadge Component
 * 
 * Badge visuel flottant qui indique que le mode dev est actif.
 * Cliquable pour toggle rapidement le dev mode.
 */

import { useEffect, useState } from 'react';
import { useDevMode } from '@/lib/contexts/DevModeContext';

export function DevModeBadge() {
  const { isDevMode, toggleDevMode } = useDevMode();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isDevMode) return null;

  return (
    <button
      onClick={toggleDevMode}
      className="fixed bottom-4 right-4 z-[100] px-3 py-2 bg-purple-600 text-white text-xs font-semibold rounded-lg shadow-lg hover:bg-purple-700 transition-colors flex items-center gap-2 animate-pulse"
      title="Click pour désactiver le Dev Mode"
    >
      <span className="text-sm">🛠️</span>
      <span>DEV MODE</span>
    </button>
  );
}
