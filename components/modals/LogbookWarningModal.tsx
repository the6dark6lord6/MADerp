'use client';

/**
 * LogbookWarningModal Component
 * 
 * Avertit le tech s'il essaie de partir sans avoir soumis l'inspection de conformité
 * Conditionnel à:
 * - Véhicule utilisé
 * - Première sortie de la journée
 * - Changement de quart
 */

import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { BaseModal } from './BaseModal';

interface LogbookWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitLogbook: () => void;
  onForceDepart: () => void;
  vehicleId?: string;
  isFirstDepartureToday: boolean;
  isShiftChange: boolean;
}

export function LogbookWarningModal({
  isOpen,
  onClose,
  onSubmitLogbook,
  onForceDepart,
  vehicleId,
  isFirstDepartureToday,
  isShiftChange,
}: LogbookWarningModalProps) {
  const showDebugTools = useShowDebugTools();
  
  const reasons = [];
  if (isFirstDepartureToday) reasons.push('Première sortie de la journée');
  if (isShiftChange) reasons.push('Changement de quart');
  if (vehicleId) reasons.push(`Véhicule: ${vehicleId}`);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      closable={false}
      size="md"
    >
      <div className="space-y-6">
        {/* Critical Warning */}
        <div className="bg-red-50 border-4 border-red-600 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0">
              <svg className="w-12 h-12 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-red-900 uppercase">
                ⚠️ Inspection de Conformité Manquante
              </h3>
            </div>
          </div>

          <div className="bg-white border border-red-300 rounded-lg p-4 mb-4">
            <p className="text-red-900 font-semibold text-center text-lg mb-3">
              !!! INSPECTION DE CONFORMITÉ AVANT DÉPART NON TRANSMISE !!!
            </p>
            <p className="text-red-800 text-sm text-center">
              Vous devez soumettre votre inspection avant de quitter la zone
            </p>
          </div>

          {/* Raisons */}
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-4">
            <p className="text-sm font-semibold text-amber-900 mb-2">
              Inspection requise car:
            </p>
            <ul className="space-y-1">
              {reasons.map((reason, idx) => (
                <li key={idx} className="flex items-center gap-2 text-sm text-amber-800">
                  <span className="text-amber-600">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Important Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <span className="flex-shrink-0 text-blue-600">ℹ️</span>
            <div className="text-sm text-blue-900">
              <p className="font-semibold mb-1">Pourquoi c'est important:</p>
              <ul className="space-y-1 text-blue-800">
                <li>• Protection légale en cas d'accident</li>
                <li>• Conformité réglementaire obligatoire</li>
                <li>• Responsabilité du technicien engagée</li>
                <li>• Documentation avant-intervention critique</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Debug Button */}
        {showDebugTools && (
          <button
            onClick={() => {
              console.info('🧪 Debug: Forçant le départ sans logbook');
              onForceDepart();
            }}
            className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors text-sm"
          >
            🧪 Debug: Forcer Départ (Skip Logbook)
          </button>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={onSubmitLogbook}
            className="w-full px-6 py-4 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-lg transition-colors"
          >
            ✅ Soumettre Inspection Maintenant
          </button>
          
          <button
            onClick={onClose}
            className="w-full px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
          >
            Retourner (Je reste dans la zone)
          </button>
        </div>

        {/* Warning Footer */}
        <div className="text-center">
          <p className="text-xs text-red-600 font-semibold">
            ⚠️ Vous ne pouvez PAS partir sans inspection de conformité
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Cette vérification protège VOUS et l'entreprise
          </p>
        </div>
      </div>
    </BaseModal>
  );
}
