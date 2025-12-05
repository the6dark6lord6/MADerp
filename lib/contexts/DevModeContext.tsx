'use client';

/**
 * DevModeContext
 * 
 * Système de mode développement togglable pour activer/désactiver
 * les outils de debug et simulation sans rebuild.
 * 
 * Fonctionnalités en Dev Mode:
 * - Boutons debug navigation (simuler geofence, GPS events)
 * - Boutons skip (skip photos/vidéos/audio dans modals)
 * - Boutons test modals (ouvrir modals manuellement)
 * - Logs détaillés dans console
 * - Indicateurs visuels de debug
 * 
 * Toggle via: Menu Superadmin → Paramètres → Dev Mode
 * Persistance: localStorage
 */

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface DevModeContextType {
  isDevMode: boolean;
  toggleDevMode: () => void;
  enableDevMode: () => void;
  disableDevMode: () => void;
}

const DevModeContext = createContext<DevModeContextType | undefined>(undefined);

const DEV_MODE_STORAGE_KEY = 'mad_crm_dev_mode';

export function DevModeProvider({ children }: { children: ReactNode }) {
  const [isDevMode, setIsDevMode] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Hydrate from localStorage on mount (client-side only)
  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(DEV_MODE_STORAGE_KEY);
      if (stored === 'true') {
        setIsDevMode(true);
        console.info('🛠️ Dev Mode ENABLED (from localStorage)');
      }
    }
  }, []);

  const toggleDevMode = () => {
    const newValue = !isDevMode;
    setIsDevMode(newValue);
    if (typeof window !== 'undefined') {
      localStorage.setItem(DEV_MODE_STORAGE_KEY, String(newValue));
    }
    
    if (newValue) {
      console.info('🛠️ Dev Mode ENABLED - Debug tools now visible');
    } else {
      console.info('✅ Dev Mode DISABLED - Production mode active');
    }
  };

  const enableDevMode = () => {
    setIsDevMode(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(DEV_MODE_STORAGE_KEY, 'true');
    }
    console.info('🛠️ Dev Mode ENABLED');
  };

  const disableDevMode = () => {
    setIsDevMode(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem(DEV_MODE_STORAGE_KEY, 'false');
    }
    console.info('✅ Dev Mode DISABLED');
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return <>{children}</>;
  }

  return (
    <DevModeContext.Provider value={{ isDevMode, toggleDevMode, enableDevMode, disableDevMode }}>
      {children}
    </DevModeContext.Provider>
  );
}

export function useDevMode() {
  const context = useContext(DevModeContext);
  
  if (context === undefined) {
    throw new Error('useDevMode must be used within a DevModeProvider');
  }
  return context;
}

/**
 * Hook pour conditionner l'affichage des outils de debug
 * 
 * Usage:
 * const showDebug = useShowDebugTools();
 * {showDebug && <DebugButton />}
 */
export function useShowDebugTools() {
  const context = useContext(DevModeContext);

  // During SSR, return false
  if (typeof window === 'undefined') {
    return false;
  }

  // If provider not available, return false (graceful degradation)
  if (context === undefined) {
    return false;
  }

  return context.isDevMode;
}
