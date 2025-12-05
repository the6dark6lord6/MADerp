/**
 * RepairModal Component
 * 
 * Modal SIMPLE pour phase réparation
 * Actions: 1) Vidéo réparation, 2) Question "Problème réglé?"
 */

'use client';

import { useState } from 'react';
import { BaseModal } from './BaseModal';

interface RepairModalProps {
  isOpen: boolean;
  onClose?: () => void;
  problemNumber: number;
  cycleNumber: number;
  hypothesis: string;
  onVideoSubmit: (videoUrl: string) => Promise<void>;
  onResolutionAnswer: (resolved: boolean, photos?: string[]) => Promise<void>;
}

export function RepairModal({
  isOpen,
  onClose,
  problemNumber,
  cycleNumber,
  hypothesis,
  onVideoSubmit,
  onResolutionAnswer,
}: RepairModalProps) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoSubmitted, setVideoSubmitted] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [answering, setAnswering] = useState(false);

  const handleVideoRecord = () => {
    // TODO: Open camera for video recording
    const mockUrl = prompt('Simuler vidéo réparation URL (dev mode):');
    if (mockUrl) {
      setVideoUrl(mockUrl);
    }
  };

  const handleSubmitVideo = async () => {
    if (!videoUrl) {
      alert('Veuillez enregistrer une vidéo de la réparation');
      return;
    }

    try {
      await onVideoSubmit(videoUrl);
      setVideoSubmitted(true);
    } catch (error) {
      console.error('Error submitting repair video:', error);
      alert('Erreur lors de la soumission');
    }
  };

  const handleResolved = async (resolved: boolean) => {
    if (resolved) {
      // If resolved, prompt for photos
      const photoPrompt = confirm('Prendre les photos de la réparation maintenant?\n(Photos après réparation + pièces remplacées)');
      
      if (photoPrompt) {
        // TODO: Open camera for photos
        alert('Camera pour photos (bientôt disponible).\n\nPour l\'instant simulé comme pris.');
        // Simulate photos taken
        setPhotos(['photo1.jpg', 'photo2.jpg', 'photo3.jpg']);
      }
    }

    setAnswering(true);
    try {
      await onResolutionAnswer(resolved, resolved ? photos : undefined);
      // Modal will close and next action will be triggered automatically
    } catch (error) {
      console.error('Error submitting resolution answer:', error);
      alert('Erreur lors de la soumission');
      setAnswering(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Réparation - Problème #${problemNumber}`}
      icon="🔧"
      size="md"
      closable={false} // Must complete repair flow
    >
      <div className="space-y-4">
        {/* Hypothesis Reminder */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-xs text-blue-700 mb-1">Hypothèse à tester</p>
          <p className="text-sm font-semibold text-blue-900">
            {hypothesis}
          </p>
          {cycleNumber > 1 && (
            <p className="text-xs text-blue-600 mt-1">
              Cycle #{cycleNumber} - Nouvelles tentative
            </p>
          )}
        </div>

        {/* Video Section */}
        {!videoSubmitted ? (
          <>
            {/* Instructions */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-green-900 mb-2">
                📹 Vidéo Réparation Requise (30-90 secondes)
              </p>
              <div className="space-y-1 text-xs text-green-800">
                <p>Explique dans la vidéo:</p>
                <ul className="list-disc list-inside ml-2 space-y-0.5">
                  <li>Quelles pièces tu remplaces</li>
                  <li>Quels outils tu utilises</li>
                  <li>Les étapes de la réparation</li>
                  <li>Les numéros de pièces (important!)</li>
                </ul>
              </div>
            </div>

            {/* Video Recorder */}
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
              {!videoUrl ? (
                <>
                  <div className="text-slate-400 text-5xl mb-3">📹</div>
                  <p className="text-sm text-slate-600 mb-4">
                    Enregistre ta vidéo de réparation
                  </p>
                  <button
                    onClick={handleVideoRecord}
                    className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                  >
                    📹 Enregistrer Vidéo
                  </button>
                  <p className="text-xs text-slate-500 mt-2">
                    Durée: 30 à 90 secondes
                  </p>
                </>
              ) : (
                <>
                  <div className="text-green-600 text-5xl mb-3">✅</div>
                  <p className="text-sm text-green-700 font-medium mb-2">
                    Vidéo enregistrée!
                  </p>
                  <p className="text-xs text-slate-600 mb-3">
                    {videoUrl}
                  </p>
                  <button
                    onClick={handleVideoRecord}
                    className="text-xs text-blue-600 hover:text-blue-700 underline"
                  >
                    Ré-enregistrer
                  </button>
                </>
              )}
            </div>

            {/* Submit Video Button */}
            <button
              onClick={handleSubmitVideo}
              disabled={!videoUrl}
              className="w-full px-4 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {videoUrl ? '✅ Soumettre Vidéo → Passer à Réparation' : '📹 Enregistrer vidéo d\'abord'}
            </button>
          </>
        ) : (
          <>
            {/* Video Submitted - Now Ask Resolution */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
              <div className="text-green-600 text-4xl mb-2">✅</div>
              <p className="text-sm font-semibold text-green-900">
                Vidéo de réparation soumise!
              </p>
            </div>

            {/* Resolution Question */}
            <div className="text-center py-4">
              <p className="text-lg font-semibold text-slate-900 mb-2">
                Le problème est-il réglé?
              </p>
              <p className="text-sm text-slate-600">
                Teste le véhicule avant de répondre
              </p>
            </div>

            {/* Answer Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleResolved(false)}
                disabled={answering}
                className="px-4 py-4 border-2 border-orange-300 bg-orange-50 text-orange-900 rounded-lg font-semibold hover:bg-orange-100 transition-colors disabled:opacity-50"
              >
                ❌ Non, Pas Réglé
              </button>
              <button
                onClick={() => handleResolved(true)}
                disabled={answering}
                className="px-4 py-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                ✅ Oui, Réglé!
              </button>
            </div>

            {/* Info */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <span className="text-base">💡</span>
                <div className="text-xs text-slate-700">
                  <p className="font-semibold mb-1">Prochaine étape</p>
                  <p>
                    <strong>Si OUI</strong>: Tu seras invité à prendre des photos de la réparation<br/>
                    <strong>Si NON</strong>: Retour au diagnostic avec nouvelle hypothèse
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </BaseModal>
  );
}
