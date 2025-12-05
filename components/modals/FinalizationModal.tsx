/**
 * FinalizationModal Component
 *
 * Phase finale: photos obligatoires + rapport audio.
 * Photos requises: 4 coins + 1 par reparation (problèmes résolues ou, à défaut, toutes les réparations prévues).
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { BaseModal } from './BaseModal';
import {
  PhotoCapture,
  CapturedPhoto,
  AudioRecorder,
  AudioMetadata,
  MediaManager,
  MediaData,
  photoToMediaData,
  audioToMediaData,
} from '@/components/media';
import { uploadMedia } from '@/lib/services/media-upload';

interface FinalizationModalProps {
  isOpen: boolean;
  onClose?: () => void;
  incidentId: string;
  techId: string;
  gpsPosition?: { lat: number; lng: number } | null;
  problemsSummary: Array<{
    problemNumber: number;
    description: string;
    cyclesCount: number;
    resolved: boolean;
  }>;
  onFinalize: (data: FinalizationData) => Promise<void>;
}

export interface FinalizationData {
  finalPhotos: string[]; // Uploaded photo URLs
  finalReport: string; // Audio URL
  techSignature?: string;
}

type FinalizationStep = 'summary' | 'photos' | 'audio';

export function FinalizationModal({
  isOpen,
  onClose,
  incidentId,
  techId,
  gpsPosition,
  problemsSummary,
  onFinalize,
}: FinalizationModalProps) {
  const showDebugTools = useShowDebugTools();
  const [step, setStep] = useState<FinalizationStep>('summary');
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [showAudioRecorder, setShowAudioRecorder] = useState(false);
  const [finalPhotos, setFinalPhotos] = useState<MediaData[]>([]);
  const [finalAudio, setFinalAudio] = useState<MediaData[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const mountedRef = useRef(true);

  const cornerLabels = [
    'Coin Avant Gauche',
    'Coin Avant Droit',
    'Coin Arriere Gauche',
    'Coin Arriere Droit',
  ];
  // Une photo par réparation: on privilégie les réparations résolues;
  // si aucune n'est marquée résolue, on retombe sur toutes les réparations prévues par le dispatch.
  const repairSource = (() => {
    const resolved = problemsSummary.filter((p) => p.resolved);
    return resolved.length ? resolved : problemsSummary;
  })();
  const repairLabels = repairSource.map(
    (p, idx) =>
      `Reparation #${p.problemNumber || idx + 1}${p.description ? ` - ${p.description}` : ''}`
  );
  const requiredLabels = [...cornerLabels, ...repairLabels];
  const minRequiredPhotos = requiredLabels.length;
  const extractLabel = (photo: MediaData) => photo.label || (photo.metadata as any)?.label || '';
  const missingLabels = requiredLabels.filter(
    (label) => !finalPhotos.some((photo) => extractLabel(photo) === label)
  );
  const hasRequiredPhotos = missingLabels.length === 0;
  const hasAudio = finalAudio.length > 0;

  // Track true open/close transitions to prevent multiple resets
  const wasOpenRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      return;
    }
    if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      setStep('summary');
      setShowPhotoCapture(false);
      setShowAudioRecorder(false);
      setFinalPhotos([]);
      setFinalAudio([]);
      setUploading(false);
      setSubmitting(false);
    }
    return () => {
      mountedRef.current = false;
    };
  }, [isOpen]);

  const handleStartPhotoCapture = () => {
    setShowPhotoCapture(true);
    setStep('photos');
  };

  const handlePhotoCaptureComplete = async (capturedPhotos: CapturedPhoto[]) => {
    if (!mountedRef.current) return;
    setUploading(true);
    try {
      const uploaded: MediaData[] = [];
      for (const photo of capturedPhotos) {
        const result = await uploadMedia(photo.blob, {
          type: 'photo',
          incidentId,
          techId,
          category: 'finalization',
          metadata: {
            gps: photo.metadata.gps,
            timestamp: photo.metadata.timestamp,
            width: photo.metadata.width,
            height: photo.metadata.height,
            label: photo.label,
          },
        });

        if (result.success && result.url) {
          const mediaData = photoToMediaData(photo);
          mediaData.url = result.url;
          mediaData.label = photo.label;
          uploaded.push(mediaData);
        }
      }
      if (uploaded.length) {
        if (mountedRef.current) {
          setFinalPhotos((prev) => [...prev, ...uploaded]);
        }
      }
    } catch (error) {
      console.error('Error uploading photos:', error);
      alert('Erreur lors du televersement des photos');
    } finally {
      if (mountedRef.current) {
        setUploading(false);
        setShowPhotoCapture(false);
      }
    }
  };

  const handlePhotoCaptureCancel = () => {
    setShowPhotoCapture(false);
  };

  const handleStartAudioRecording = () => {
    setShowAudioRecorder(true);
  };

  const handleAudioRecordingComplete = async (audioBlob: Blob, metadata: AudioMetadata) => {
    if (!mountedRef.current) return;
    setUploading(true);
    try {
      const result = await uploadMedia(audioBlob, {
        type: 'audio',
        incidentId,
        techId,
        category: 'finalization_report',
        metadata: {
          timestamp: metadata.timestamp,
          duration: metadata.duration,
        },
      });

      if (result.success && result.url) {
        const audioMedia = audioToMediaData(audioBlob, metadata);
        audioMedia.url = result.url;
        if (mountedRef.current) {
          setFinalAudio([audioMedia]);
        }
      }
    } catch (error) {
      console.error('Error uploading audio report:', error);
      alert('Erreur lors du televersement du rapport');
    } finally {
      if (mountedRef.current) {
        setUploading(false);
        setShowAudioRecorder(false);
      }
    }
  };

  const handleAudioRecorderCancel = () => {
    setShowAudioRecorder(false);
  };

  const handleContinueToAudio = () => {
    if (!hasRequiredPhotos) {
      alert(
        `Ajoute toutes les photos requises avant de continuer:\n- 4 coins du vehicule\n- 1 par reparation (${missingLabels.length} manquante${missingLabels.length > 1 ? 's' : ''})`
      );
      return;
    }
    setStep('audio');
  };

  const handleSubmit = async () => {
    if (!hasRequiredPhotos) {
      alert('Photos finales manquantes: complete tous les coins et chaque reparation.');
      return;
    }
    if (!finalAudio[0]) {
      alert('Rapport vocal requis pour finaliser');
      return;
    }

    setSubmitting(true);
    try {
      await onFinalize({
        finalPhotos: finalPhotos.map((photo) => photo.url),
        finalReport: finalAudio[0].url,
      });
      onClose?.();
    } catch (error) {
      console.error('Error submitting finalization:', error);
      alert('Erreur lors de la soumission');
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  if (showPhotoCapture) {
    return (
      <div className="fixed inset-0 z-50 bg-black">
        <PhotoCapture
          onPhotosComplete={handlePhotoCaptureComplete}
          onCancel={handlePhotoCaptureCancel}
          minPhotos={minRequiredPhotos}
          maxPhotos={Math.max(15, minRequiredPhotos)}
          gpsPosition={gpsPosition}
          label="Photos finales"
          requiredLabels={requiredLabels}
        />
      </div>
    );
  }

  if (showAudioRecorder) {
    return (
      <AudioRecorder
        onRecordingComplete={handleAudioRecordingComplete}
        onCancel={handleAudioRecorderCancel}
        minDuration={10}
        maxDuration={180}
        label="Rapport vocal final"
      />
    );
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Finalisation de l'intervention"
      icon="*"
      size="lg"
      closable={true}
    >
      <div className="space-y-4">
        {step === 'summary' && (
          <>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">OK</span>
                <div>
                  <p className="text-sm font-semibold text-green-900">
                    Tous les problemes sont resolus
                  </p>
                  <p className="text-xs text-green-700">
                    {problemsSummary.length} probleme{problemsSummary.length > 1 ? 's' : ''} traite
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {problemsSummary.map((problem) => (
                  <div
                    key={problem.problemNumber}
                    className="bg-white rounded-lg p-3 border border-green-200"
                  >
                    <div className="flex items-start justify-between mb-1">
                      <p className="text-sm font-medium text-slate-900">
                        Probleme #{problem.problemNumber}
                      </p>
                      <span className="text-green-600 text-sm">Regle</span>
                    </div>
                    <p className="text-xs text-slate-600 mb-1">{problem.description}</p>
                    <p className="text-xs text-slate-500">
                      {problem.cyclesCount} cycle{problem.cyclesCount > 1 ? 's' : ''} diagnostic-reparation
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-amber-900">Photos obligatoires</p>
              <p className="text-xs text-amber-800">
                4 coins + {repairLabels.length} reparation{repairLabels.length > 1 ? 's' : ''} ={' '}
                {minRequiredPhotos} photos minimum
              </p>
              {!hasRequiredPhotos && (
                <p className="text-xs text-amber-700 mt-1 font-mono break-words">
                  Manquantes: {missingLabels.join(', ') || '---'}
                </p>
              )}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-blue-900 mb-2">Etapes de finalisation</p>
              <div className="space-y-2 text-sm text-blue-800">
                <div className="flex items-center gap-2">
                  <span className="text-blue-600">1.</span>
                  <span>Photos finales etiquetees (coins + reparations)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-blue-600">2.</span>
                  <span>Rapport audio final</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-blue-600">3.</span>
                  <span>Soumettre pour terminer</span>
                </div>
              </div>
            </div>

            {showDebugTools && (
              <button
                onClick={() => {
                  // Debug désactivé (éviter 404)
                  setFinalPhotos([]);
                }}
                className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors text-sm"
              >
                Debug: remplir photos obligatoires
              </button>
            )}

            <button
              onClick={handleStartPhotoCapture}
              disabled={uploading}
              className="w-full px-4 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              Commencer la finalisation
            </button>
          </>
        )}

        {step === 'photos' && (
          <>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-green-900">Photos finales requises</p>
              <p className="text-xs text-green-800">
                4 coins (avant/arriere gauche/droite) + 1 photo par reparation
              </p>
              <p className="text-xs text-green-800">
                Minimum: {minRequiredPhotos} photos (manquantes: {missingLabels.length})
              </p>
            </div>

            {uploading && (
              <div className="border border-dashed border-blue-300 rounded-lg p-3 text-sm text-blue-700 bg-blue-50 text-center">
                Televersement des photos...
              </div>
            )}

            <MediaManager
              medias={finalPhotos}
              onMediasChange={setFinalPhotos}
              onCapture={handleStartPhotoCapture}
              captureLabel="Prendre photos finales"
              maxItems={15}
            />

            {!hasRequiredPhotos ? (
              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2 font-mono break-words">
                Manquantes: {missingLabels.join(', ')}
              </div>
            ) : (
              <div className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg p-2">
                Toutes les photos obligatoires sont presentes.
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setStep('summary')}
                className="px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
              >
                Retour
              </button>
              <button
                onClick={handleContinueToAudio}
                className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
                disabled={!hasRequiredPhotos}
              >
                Continuer vers le rapport
              </button>
            </div>
          </>
        )}

        {step === 'audio' && (
          <>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">Info</span>
                <p className="text-sm font-semibold text-green-900">
                  {finalPhotos.length} photo{finalPhotos.length > 1 ? 's' : ''} televersee
                </p>
              </div>
              <p className="text-xs text-green-700">
                Ajoute ton rapport vocal final pour clore l'intervention
              </p>
            </div>

            {uploading && (
              <div className="border border-dashed border-blue-300 rounded-lg p-3 text-sm text-blue-700 bg-blue-50 text-center">
                Televersement du rapport vocal...
              </div>
            )}

            <MediaManager
              medias={finalAudio}
              onMediasChange={setFinalAudio}
              onCapture={handleStartAudioRecording}
              captureLabel="Enregistrer rapport vocal"
              allowMultiple={false}
              maxItems={1}
            />

            {!hasAudio && (
              <p className="text-xs text-center text-amber-600">Rapport vocal requis pour finaliser</p>
            )}

            {showDebugTools && (
              <button
                onClick={() => {
                  setFinalAudio([
                    { id: 'debug-audio', type: 'audio', url: 'debug-final-report.mp3', timestamp: new Date() },
                  ]);
                }}
                disabled={submitting}
                className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors text-sm"
              >
                Debug: ajouter audio factice
              </button>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setStep('photos')}
                disabled={submitting}
                className="px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Revoir les photos
              </button>
              <button
                onClick={handleSubmit}
                disabled={!hasAudio || submitting}
                className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Envoi...' : 'Finaliser'}
              </button>
            </div>
          </>
        )}
      </div>
    </BaseModal>
  );
}
