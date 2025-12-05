/**
 * IterationModal Component
 * 
 * Modal pour soumettre une itération hypothèse-test
 * Cœur du processus diagnostic-réparation itératif
 */

'use client';

import { useState } from 'react';
import { BaseModal } from './BaseModal';

interface IterationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMode: 'diagnostic' | 'repair';
  iterationNumber: number;
  onSubmit: (data: IterationData) => Promise<void>;
}

export interface IterationData {
  hypothesis: string;
  mode: 'diagnostic' | 'repair';
  testDescription: string;
  testOutcome: 'in_progress' | 'failed' | 'success';
  testNotes?: string;
  hypothesisVideoUrl?: string; // TODO: Video upload
  hypothesisPhotoUrls?: string[]; // TODO: Photo upload
}

export function IterationModal({
  isOpen,
  onClose,
  currentMode,
  iterationNumber,
  onSubmit,
}: IterationModalProps) {
  const [mode, setMode] = useState<'diagnostic' | 'repair'>(currentMode);
  const [hypothesis, setHypothesis] = useState('');
  const [testDescription, setTestDescription] = useState('');
  const [testOutcome, setTestOutcome] = useState<IterationData['testOutcome']>('in_progress');
  const [testNotes, setTestNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    // Validation
    if (!hypothesis.trim()) {
      alert('Veuillez entrer votre hypothèse');
      return;
    }
    if (!testDescription.trim()) {
      alert('Veuillez décrire votre test/action');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        hypothesis,
        mode,
        testDescription,
        testOutcome,
        testNotes: testNotes || undefined,
      });

      // Reset form
      setHypothesis('');
      setTestDescription('');
      setTestOutcome('in_progress');
      setTestNotes('');
      
      onClose();
    } catch (error) {
      console.error('Error submitting iteration:', error);
      alert('Erreur lors de la soumission');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Itération #${iterationNumber}`}
      icon="🔬"
      size="lg"
      closable={true}
    >
      <div className="space-y-4">
        {/* Mode Toggle */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Mode actuel
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('diagnostic')}
              className={`px-4 py-3 rounded-lg font-medium transition-colors ${
                mode === 'diagnostic'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              🔍 Diagnostic
            </button>
            <button
              type="button"
              onClick={() => setMode('repair')}
              className={`px-4 py-3 rounded-lg font-medium transition-colors ${
                mode === 'repair'
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              🔧 Réparation
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'diagnostic' 
              ? 'Tu testes une hypothèse pour identifier le problème'
              : 'Tu appliques une solution pour réparer le problème'}
          </p>
        </div>

        {/* Hypothesis */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Hypothèse / Raisonnement *
          </label>
          <textarea
            value={hypothesis}
            onChange={(e) => setHypothesis(e.target.value)}
            placeholder={
              mode === 'diagnostic'
                ? 'Ex: Alternateur défectueux - voltage anormal détecté'
                : 'Ex: Remplacement alternateur devrait régler le problème'
            }
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            rows={3}
            required
          />
          <p className="text-xs text-slate-500 mt-1">
            Explique ton raisonnement professionnel
          </p>
        </div>

        {/* Video Placeholder */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-purple-900">
              📹 Vidéo diagnostic (optionnel)
            </span>
            <span className="text-xs bg-purple-200 text-purple-800 px-2 py-0.5 rounded">
              30-90s
            </span>
          </div>
          <p className="text-xs text-purple-700 mb-2">
            Explique visuellement ton raisonnement (recommandé)
          </p>
          <button
            type="button"
            className="w-full px-3 py-2 bg-white border border-purple-300 text-purple-700 rounded text-xs font-medium hover:bg-purple-50 transition-colors"
            disabled
          >
            📹 Enregistrer vidéo (bientôt disponible)
          </button>
        </div>

        {/* Test/Action Description */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            {mode === 'diagnostic' ? 'Test effectué *' : 'Action effectuée *'}
          </label>
          <textarea
            value={testDescription}
            onChange={(e) => setTestDescription(e.target.value)}
            placeholder={
              mode === 'diagnostic'
                ? 'Ex: Mesuré voltage batterie et alternateur avec multimètre'
                : 'Ex: Remplacé alternateur OEM #67890, installé courroie neuve Gates K060912'
            }
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            rows={3}
            required
          />
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'diagnostic'
              ? 'Décris le test que tu as fait pour valider/invalider ton hypothèse'
              : 'Décris la réparation effectuée avec pièces utilisées'}
          </p>
        </div>

        {/* Test Outcome */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Résultat *
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setTestOutcome('in_progress')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                testOutcome === 'in_progress'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              ⋯ En cours
            </button>
            <button
              type="button"
              onClick={() => setTestOutcome('failed')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                testOutcome === 'failed'
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              ✗ Échec
            </button>
            <button
              type="button"
              onClick={() => setTestOutcome('success')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                testOutcome === 'success'
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              ✓ Succès
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {testOutcome === 'in_progress' && 'Test pas encore terminé, tu continues'}
            {testOutcome === 'failed' && 'Hypothèse invalidée ou réparation inefficace, nouvelle itération nécessaire'}
            {testOutcome === 'success' && 'Problème résolu! Prêt à finaliser'}
          </p>
        </div>

        {/* Additional Notes (if outcome not success) */}
        {testOutcome !== 'success' && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Notes additionnelles (optionnel)
            </label>
            <textarea
              value={testNotes}
              onChange={(e) => setTestNotes(e.target.value)}
              placeholder="Ex: Problème persiste, besoin nouvelle hypothèse..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              rows={2}
            />
          </div>
        )}

        {/* Info */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <span className="text-base flex-shrink-0">💡</span>
            <div className="text-xs text-slate-700">
              <p className="font-semibold mb-1">Process itératif</p>
              <p>
                Tu peux soumettre autant d'itérations que nécessaire. 
                Chaque hypothèse-test est enregistrée et horodatée.
                {testOutcome === 'success' && ' Si ce test a réussi, tu pourras finaliser l\'intervention!'}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            disabled={submitting}
            className="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || !hypothesis.trim() || !testDescription.trim()}
            className={`flex-1 px-4 py-3 rounded-lg font-medium transition-colors disabled:opacity-50 ${
              testOutcome === 'success'
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {submitting ? '⏳ Envoi...' : 
             testOutcome === 'success' ? '✓ Soumettre (Succès!)' :
             '📝 Soumettre Itération'}
          </button>
        </div>
      </div>
    </BaseModal>
  );
}
