/**
 * AcceptanceModal Component
 * 
 * Modal d'acceptation de responsabilité d'intervention
 * S'ouvre quand tech voit une intervention assignée
 */

'use client';

import { useState } from 'react';
import { BaseModal } from './BaseModal';

interface AcceptanceModalProps {
  isOpen: boolean;
  onClose?: () => void;
  incident: {
    clientName: string;
    problemDescription: string;
    locationDescription: string | null;
    distance?: number; // en mètres
  };
  interventionType?: {
    name: string;
    diagnosticRepairPoolMinutes: number;
  };
  onAccept: () => Promise<void>;
  onRefuse: () => void;
}

export function AcceptanceModal({
  isOpen,
  onClose,
  incident,
  interventionType,
  onAccept,
  onRefuse,
}: AcceptanceModalProps) {
  const [accepting, setAccepting] = useState(false);

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await onAccept();
      // Modal will close automatically after transition
    } catch (error) {
      console.error('Error accepting intervention:', error);
      alert('Erreur lors de l\'acceptation');
      setAccepting(false);
    }
  };

  const handleRefuse = () => {
    if (confirm('Êtes-vous sûr de refuser cette intervention?')) {
      onRefuse();
    }
  };

  // Calculate distance display
  const distanceKm = incident.distance ? (incident.distance / 1000).toFixed(1) : null;
  const distanceColor = 
    !distanceKm ? 'text-slate-600' :
    parseFloat(distanceKm) < 50 ? 'text-green-600' :
    parseFloat(distanceKm) < 150 ? 'text-orange-600' :
    'text-red-600';
  
  const distanceIcon =
    !distanceKm ? '📍' :
    parseFloat(distanceKm) < 50 ? '✅' :
    parseFloat(distanceKm) < 150 ? '⚠️' :
    '🚨';

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Nouvelle Intervention"
      icon="📋"
      size="md"
      closable={true} // Can close - timer continues
    >
      <div className="space-y-4">
        {/* Incident Info */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Client</p>
            <p className="font-semibold text-slate-900">{incident.clientName}</p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">Problème</p>
            <p className="text-sm text-slate-900">{incident.problemDescription}</p>
          </div>

          {incident.locationDescription && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Localisation</p>
              <p className="text-sm text-slate-900">{incident.locationDescription}</p>
            </div>
          )}

          {distanceKm && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Distance</p>
              <p className={`text-sm font-medium ${distanceColor}`}>
                {distanceIcon} {distanceKm} km
                {parseFloat(distanceKm) > 150 && (
                  <span className="text-xs ml-2 text-red-600">
                    (Trajet long)
                  </span>
                )}
              </p>
            </div>
          )}
        </div>

        {/* Intervention Type Info */}
        {interventionType && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-700 mb-1">Type d'intervention</p>
            <p className="font-medium text-blue-900">{interventionType.name}</p>
            <p className="text-xs text-blue-600 mt-1">
              ⏱️ Temps standard: {interventionType.diagnosticRepairPoolMinutes} minutes
            </p>
          </div>
        )}

        {/* Responsibility Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <span className="text-lg flex-shrink-0">⚠️</span>
            <div className="text-xs text-amber-900">
              <p className="font-semibold mb-1">Acceptation de responsabilité</p>
              <p className="text-amber-800">
                En acceptant cette intervention, vous prenez la responsabilité de:
              </p>
              <ul className="list-disc list-inside mt-1 space-y-0.5 text-amber-800">
                <li>Vous rendre sur le site dans les délais raisonnables</li>
                <li>Effectuer le diagnostic et les réparations nécessaires</li>
                <li>Documenter l'intervention (photos, rapport)</li>
                <li>Respecter les temps standards alloués</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Info GPS */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>📍</span>
            <p>
              Le GPS tracking démarrera automatiquement après acceptation pour calculer le trajet et l'arrivée sur site.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={handleRefuse}
            disabled={accepting}
            className="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ❌ Refuser
          </button>
          <button
            onClick={handleAccept}
            disabled={accepting}
            className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {accepting ? '⏳ Acceptation...' : '✅ Accepter'}
          </button>
        </div>

        {/* Additional Info */}
        <div className="text-xs text-center text-slate-500">
          Votre décision sera horodatée et enregistrée dans le système
        </div>
      </div>
    </BaseModal>
  );
}
