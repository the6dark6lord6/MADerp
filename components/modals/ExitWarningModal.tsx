/**
 * ExitWarningModal Component
 * 
 * Warning avant sortie de zone sans livrables complets
 */

'use client';

import { BaseModal } from './BaseModal';

interface ExitWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  missingDeliverables: string[];
  onReturn: () => void;
  onForceExit: () => void;
}

export function ExitWarningModal({
  isOpen,
  onClose,
  missingDeliverables,
  onReturn,
  onForceExit,
}: ExitWarningModalProps) {
  const handleReturn = () => {
    onReturn();
    onClose();
  };

  const handleForceExit = () => {
    if (confirm('Êtes-vous sûr? L\'intervention sera marquée INCOMPLÈTE et bloquera la facturation.')) {
      onForceExit();
      onClose();
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Attention!"
      icon="⚠️"
      size="md"
      closable={true}
    >
      <div className="space-y-4">
        {/* Warning message */}
        <div className="text-center">
          <div className="text-lg font-medium text-slate-900 mb-2">
            Vous quittez le site mais il manque:
          </div>
        </div>

        {/* Missing items */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <ul className="space-y-2">
            {missingDeliverables.map((item, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-red-900">
                <span className="flex-shrink-0">❌</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Geographic warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="text-sm text-amber-900 flex items-start gap-2">
            <span className="flex-shrink-0 text-lg">🌍</span>
            <div>
              <div className="font-semibold">DERNIÈRE CHANCE!</div>
              <div className="mt-1 text-amber-800 text-xs">
                Impossible de refaire 500km plus loin. Ces photos doivent être prises ICI et MAINTENANT.
              </div>
            </div>
          </div>
        </div>

        {/* Consequences */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-slate-700">
            <div className="font-semibold mb-1">Si vous quittez maintenant:</div>
            <ul className="space-y-1 ml-4">
              <li>• Intervention marquée INCOMPLÈTE</li>
              <li>• Facturation BLOQUÉE (révision manuelle)</li>
              <li>• Alerte manager automatique</li>
              <li>• Notification dans votre dossier</li>
            </ul>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={handleReturn}
            className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
          >
            ↩️ Retourner soumettre
          </button>
          <button
            onClick={handleForceExit}
            className="flex-1 px-4 py-3 border border-red-300 text-red-700 rounded-lg font-medium hover:bg-red-50 transition-colors"
          >
            🚪 Quitter quand même
          </button>
        </div>

        <div className="text-xs text-slate-500 text-center">
          Recommandé: Retourner soumettre maintenant
        </div>
      </div>
    </BaseModal>
  );
}
