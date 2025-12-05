'use client';

/**
 * DevModeToggle Component
 * 
 * Toggle pour activer/désactiver le mode développement.
 * Affiche l'état actuel et permet de basculer facilement.
 * 
 * Accessible uniquement aux superadmins.
 */

import { useDevMode } from '@/lib/contexts/DevModeContext';

export function DevModeToggle() {
  const { isDevMode, toggleDevMode } = useDevMode();

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Mode Développement
            </h3>
            {isDevMode && (
              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded">
                ACTIF
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Active les outils de debug et simulation pour tester le système sans affecter les données réelles.
          </p>
          
          {isDevMode ? (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
              <p className="text-sm font-medium text-purple-900 mb-2">
                🛠️ Fonctionnalités actives en mode dev:
              </p>
              <ul className="text-xs text-purple-800 space-y-1 list-disc list-inside">
                <li>Boutons debug navigation (simuler geofence, GPS events)</li>
                <li>Boutons skip médias (skip photos/vidéos/audio dans modals)</li>
                <li>Boutons test modals (ouvrir modals manuellement)</li>
                <li>Logs détaillés dans la console</li>
                <li>Badge visuel "DEV MODE" en bas à droite</li>
              </ul>
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-green-800">
                ✅ Mode production - Les outils de debug sont masqués
              </p>
            </div>
          )}

          <div className="flex items-center gap-4">
            <button
              onClick={toggleDevMode}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                isDevMode
                  ? 'bg-slate-600 text-white hover:bg-slate-700'
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              {isDevMode ? '❌ Désactiver Dev Mode' : '🛠️ Activer Dev Mode'}
            </button>
            
            {isDevMode && (
              <span className="text-xs text-slate-500">
                💡 Astuce: Click le badge "DEV MODE" en bas à droite pour toggle rapidement
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Warning si actif */}
      {isDevMode && (
        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <span className="text-amber-600">⚠️</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-900 mb-1">
                Attention
              </p>
              <p className="text-xs text-amber-800">
                Le mode dev est conçu pour les tests uniquement. 
                Désactivez-le avant d'utiliser le système en production avec de vraies interventions.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
