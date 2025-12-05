/**
 * FinalizationFlowPage
 *
 * Version pleine page de la finalisation (photos + audio + recap).
 */
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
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
import type { FinalizationData } from '@/components/modals/FinalizationModal';

interface FinalizationFlowProps {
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
  onClose?: () => void;
}

type FinalStep = 'photos' | 'audio' | 'recap';

export function FinalizationFlowPage({
  incidentId,
  techId,
  gpsPosition,
  problemsSummary,
  onFinalize,
  onClose,
}: FinalizationFlowProps) {
  const showDebugTools = useShowDebugTools();
  const [step, setStep] = useState<FinalStep>('photos');
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [showAudioRecorder, setShowAudioRecorder] = useState(false);
  const [finalPhotos, setFinalPhotos] = useState<MediaData[]>([]);
  const [finalAudio, setFinalAudio] = useState<MediaData[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const cornerLabels = [
    'Coin Avant Gauche',
    'Coin Avant Droit',
    'Coin Arriere Gauche',
    'Coin Arriere Droit',
  ];
  // Une photo par réparation: on prend les réparations résolues;
  // si aucune n'est marquée résolue, on retombe sur toutes les réparations prévues par le dispatch.
  const repairSource = useMemo(() => {
    const resolved = problemsSummary.filter((p) => p.resolved);
    return resolved.length ? resolved : problemsSummary;
  }, [problemsSummary]);
  const repairLabels = useMemo(
    () =>
      repairSource.map((p, idx) => {
        const desc = (p as any)?.description || (p as any)?.type_bris || 'Bris';
        const num = p.problemNumber || idx + 1;
        return `Bris ${num} - ${desc} (photo après réparation)`;
      }),
    [repairSource],
  );
  const requiredLabels = useMemo(() => [...cornerLabels, ...repairLabels], [cornerLabels, repairLabels]);
  const extractLabel = (photo: MediaData) => photo.label || (photo.metadata as any)?.label || '';
  const missingLabels = requiredLabels.filter(
    (label) => !finalPhotos.some((photo) => extractLabel(photo) === label)
  );
  const hasRequiredPhotos = missingLabels.length === 0;
  const hasAudio = finalAudio.length > 0;
  const [captureRequiredLabels, setCaptureRequiredLabels] = useState<string[] | undefined>(requiredLabels);

  const steps: { id: FinalStep; label: string }[] = [
    { id: 'photos', label: 'Photos finales' },
    { id: 'audio', label: 'Rapport audio' },
    { id: 'recap', label: 'Récap' },
  ];
  const activeIndex = steps.findIndex((s) => s.id === step);

  const handleStartPhotoCapture = (label?: string) => {
    setCaptureRequiredLabels(label ? [label] : requiredLabels);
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
      if (uploaded.length && mountedRef.current) {
        setFinalPhotos((prev) => [...prev, ...uploaded]);
      }
    } catch (error) {
      console.error('Error uploading photos:', error);
      alert('Erreur lors du téléversement des photos');
    } finally {
      if (mountedRef.current) {
        setUploading(false);
        setShowPhotoCapture(false);
      }
    }
  };

  const handleStartAudioRecording = () => {
    setShowAudioRecorder(true);
    setStep('audio');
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
      alert('Erreur lors du téléversement du rapport');
    } finally {
      if (mountedRef.current) {
        setUploading(false);
        setShowAudioRecorder(false);
      }
    }
  };

  const handleSubmit = async () => {
    if (!hasRequiredPhotos) {
      alert('Photos finales manquantes: complète tous les coins et chaque réparation.');
      setStep('photos');
      return;
    }
    if (!finalAudio[0]) {
      alert('Rapport vocal requis pour finaliser');
      setStep('audio');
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
      <div className="min-h-screen bg-slate-900">
        <PhotoCapture
          onPhotosComplete={handlePhotoCaptureComplete}
          onCancel={() => setShowPhotoCapture(false)}
          gpsPosition={gpsPosition}
          label="Photos finales"
          minPhotos={captureRequiredLabels?.length || requiredLabels.length}
          maxPhotos={20}
          requiredLabels={captureRequiredLabels}
        />
      </div>
    );
  }

  if (showAudioRecorder) {
    return (
      <div className="min-h-screen bg-slate-900">
        <AudioRecorder
          onRecordingComplete={handleAudioRecordingComplete}
          onCancel={() => setShowAudioRecorder(false)}
          minDuration={15}
          maxDuration={180}
          label="Rapport audio final"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-4xl p-6 space-y-6">
        <header className="flex items-center justify-between gap-4 sticky top-0 bg-slate-50 py-2 z-10">
          <div>
            <p className="text-xs uppercase text-slate-500">Finalisation</p>
            <h1 className="text-xl font-semibold text-slate-900">Livrables finaux</h1>
            <p className="text-sm text-slate-600">{problemsSummary.length} problème(s) traités</p>
          </div>
          <div className="flex gap-2">
            {onClose && (
              <button
                onClick={onClose}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Retour incident
              </button>
            )}
          </div>
        </header>

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 sticky top-16 bg-slate-50 py-2 z-10">
          {steps.map((s, idx) => {
            const isActive = s.id === step;
            const isDone = idx < activeIndex;
            const isBlocked = s.id === 'audio' && !hasRequiredPhotos;
            return (
              <div key={s.id} className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (isBlocked) return;
                    setStep(s.id);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isDone
                      ? 'bg-green-100 text-green-700'
                      : isBlocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {s.label}
                </button>
                {idx < steps.length - 1 && <span className="text-slate-400">→</span>}
              </div>
            );
          })}
        </div>

        {step === 'photos' && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-blue-900 mb-2">📸 Photos finales</p>
              <p className="text-xs text-blue-800">
                4 coins + 1 photo par réparation ({repairLabels.length}).
              </p>
              {!hasRequiredPhotos && (
                <p className="text-xs text-amber-700 mt-1">
                  Manquantes : {missingLabels.join(', ')}
                </p>
              )}
            </div>

            {missingLabels.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-slate-700">Prendre les photos manquantes :</p>
                <div className="flex flex-wrap gap-2">
                  {missingLabels.map((label) => (
                    <button
                      key={label}
                      onClick={() => handleStartPhotoCapture(label)}
                      className="px-3 py-2 rounded-lg border border-green-200 bg-green-50 text-sm font-semibold text-green-700 hover:bg-green-100"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {uploading && (
              <div className="border border-dashed border-blue-300 rounded-lg p-3 text-sm text-blue-700 bg-blue-50 text-center">
                ⏳ Téléversement...
              </div>
            )}

            <MediaManager
              medias={finalPhotos}
              onMediasChange={setFinalPhotos}
              onCapture={handleStartPhotoCapture}
              captureLabel="Prendre photos finales"
              allowMultiple
              maxItems={20}
            />

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-3 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                onClick={() => setStep('audio')}
                className="px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {step === 'audio' && (
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-emerald-900 mb-2">🎤 Rapport audio</p>
              <p className="text-xs text-emerald-800">
                Résume la réparation, les pièces utilisées et la validation finale.
              </p>
            </div>

            {uploading && (
              <div className="border border-dashed border-emerald-300 rounded-lg p-3 text-sm text-emerald-700 bg-emerald-50 text-center">
                ⏳ Téléversement...
              </div>
            )}

            <MediaManager
              medias={finalAudio}
              onMediasChange={setFinalAudio}
              onCapture={handleStartAudioRecording}
              captureLabel="Enregistrer rapport audio"
              allowMultiple={false}
              maxItems={1}
            />

            <div className="flex gap-3">
              <button
                onClick={() => setStep('photos')}
                className="px-4 py-3 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Retour
              </button>
              <button
                onClick={() => setStep('recap')}
                className="px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {step === 'recap' && (
          <div className="space-y-4">
            <div className="bg-slate-100 border border-slate-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-slate-900 mb-1">Récapitulatif</p>
              <p className="text-xs text-slate-700">
                Photos: {finalPhotos.length} / Audio: {hasAudio ? 'OK' : 'Manquant'}
              </p>
              {!hasRequiredPhotos && (
                <p className="text-xs text-amber-700">Photos manquantes: {missingLabels.join(', ')}</p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep('audio')}
                className="px-4 py-3 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Retour
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? 'Envoi...' : 'Soumettre'}
              </button>
            </div>
          </div>
        )}

        {showDebugTools && (
          <div className="bg-purple-50 border-2 border-purple-300 rounded-lg p-3 text-xs font-mono space-y-1">
            <div className="font-bold text-purple-900 mb-2">🐛 Debug Panel</div>
            <div>step: <span className="font-bold">{step}</span></div>
            <div>uploading: <span className="font-bold text-amber-600">{uploading.toString()}</span></div>
            <div>submitting: <span className="font-bold text-amber-600">{submitting.toString()}</span></div>
            <div>photos: <span className="font-bold">{finalPhotos.length}</span></div>
            <div>audio: <span className="font-bold">{finalAudio.length}</span></div>
          </div>
        )}
      </div>
    </div>
  );
}
