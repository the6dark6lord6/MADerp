/**
 * BillingSnoozeModal
 * 
 * Modal pour snooze une facture avec raison (support-oriented)
 * PAS de blâme, mais feedback pour amélioration continue
 */

'use client';

import { useState } from 'react';
import { X, Clock, AlertCircle, Video, HelpCircle } from 'lucide-react';

interface BillingSnoozeModalProps {
  incidentId: string;
  currentDeadline: Date;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type SnoozeCategory = 'awaiting_client' | 'missing_info' | 'complex' | 'approval' | 'technical' | 'other';

export function BillingSnoozeModal({
  incidentId,
  currentDeadline,
  isOpen,
  onClose,
  onSuccess,
}: BillingSnoozeModalProps) {
  const [category, setCategory] = useState<SnoozeCategory>('awaiting_client');
  const [detail, setDetail] = useState('');
  const [snoozeHours, setSnoozeHours] = useState(4);
  const [needsSupport, setNeedsSupport] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Raisons prédéfinies (support-oriented)
  const reasons: Array<{ value: SnoozeCategory; label: string; icon: string; description: string }> = [
    {
      value: 'awaiting_client',
      label: 'Attente info client',
      icon: '📞',
      description: 'Client doit fournir informations manquantes',
    },
    {
      value: 'missing_info',
      label: 'Info manquante intervention',
      icon: '📋',
      description: 'Tech n\'a pas capturé toutes les données nécessaires',
    },
    {
      value: 'complex',
      label: 'Complexité inhabituelle',
      icon: '🔍',
      description: 'Besoin de guidance pour tarification ou détails',
    },
    {
      value: 'approval',
      label: 'Attente approbation',
      icon: '⏸️',
      description: 'Montant élevé ou cas spécial requiert validation',
    },
    {
      value: 'technical',
      label: 'Problème technique',
      icon: '🛠️',
      description: 'Système, QuickBooks ou autre issue technique',
    },
    {
      value: 'other',
      label: 'Autre raison',
      icon: '💬',
      description: 'Autre situation (expliquer en détail)',
    },
  ];

  // Durées snooze
  const durations = [
    { hours: 2, label: '+2 heures' },
    { hours: 4, label: '+4 heures' },
    { hours: 8, label: '+8 heures' },
    { hours: 24, label: '+1 jour' },
    { hours: 48, label: '+2 jours' },
  ];

  // Calculate new deadline
  const newDeadline = new Date(currentDeadline.getTime() + snoozeHours * 60 * 60 * 1000);

  // Format date
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('fr-CA', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  };

  // Handle submit
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const response = await fetch(`/api/accounting/invoice/${incidentId}/snooze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          detail: detail || undefined,
          snoozeHours,
          needsSupport,
          videoUrl: videoUrl || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to snooze');
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Error snoozing invoice:', error);
      alert('Erreur lors du snooze. Réessayez.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const selectedReason = reasons.find(r => r.value === category);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Snooze Facturation
              </h2>
              <p className="text-sm text-slate-600">
                Identifier le blocage pour mieux t'aider
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Philosophy message */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-blue-900 font-medium">
                  Pas de blâme, seulement du support
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  On veut comprendre où ça bloque pour t'aider et améliorer le système.
                  Aucune pénalité, juste du feedback pour amélioration continue.
                </p>
              </div>
            </div>
          </div>

          {/* Reason selection */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">
              Quelle est la raison du délai?
            </label>
            <div className="space-y-2">
              {reasons.map((reason) => (
                <button
                  key={reason.value}
                  onClick={() => setCategory(reason.value)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    category === reason.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">{reason.icon}</span>
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">
                        {reason.label}
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        {reason.description}
                      </p>
                    </div>
                    {category === reason.value && (
                      <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Detail (optional) */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">
              Détails supplémentaires (optionnel)
            </label>
            <textarea
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              rows={3}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm resize-none"
              placeholder={
                category === 'other'
                  ? 'Explique la situation...'
                  : 'Informations additionnelles qui peuvent aider...'
              }
            />
          </div>

          {/* Video explanation (optional) */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">
              Vidéo explication (optionnel)
            </label>
            <div className="flex items-center gap-2">
              <Video className="w-5 h-5 text-slate-400" />
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
                placeholder="https://..."
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Lien vers vidéo expliquant la situation (si utile)
            </p>
          </div>

          {/* Snooze duration */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">
              Combien de temps as-tu besoin?
            </label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {durations.map((duration) => (
                <button
                  key={duration.hours}
                  onClick={() => setSnoozeHours(duration.hours)}
                  className={`px-4 py-3 text-sm font-medium rounded-lg border-2 transition-all ${
                    snoozeHours === duration.hours
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  {duration.label}
                </button>
              ))}
            </div>
          </div>

          {/* New deadline preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-600 mb-1">Deadline actuelle</p>
                <p className="font-semibold text-slate-900">
                  {formatDate(currentDeadline)}
                </p>
              </div>
              <div>
                <p className="text-slate-600 mb-1">Nouvelle deadline</p>
                <p className="font-semibold text-green-700">
                  {formatDate(newDeadline)}
                </p>
              </div>
            </div>
          </div>

          {/* Need support toggle */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={needsSupport}
                onChange={(e) => setNeedsSupport(e.target.checked)}
                className="mt-1 w-5 h-5 text-orange-600 rounded border-orange-300 focus:ring-orange-500"
              />
              <div className="flex-1">
                <p className="font-medium text-orange-900">
                  J'ai besoin d'aide pour résoudre ça
                </p>
                <p className="text-sm text-orange-700 mt-1">
                  Notifier dispatcher/admin pour support. Aucun jugement, on veut t'aider!
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-slate-200 bg-slate-50">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-100 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || (category === 'other' && !detail)}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold rounded-lg transition-colors"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Snooze...
              </>
            ) : (
              <>
                <Clock className="w-4 h-4" />
                Snooze +{snoozeHours}h
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
