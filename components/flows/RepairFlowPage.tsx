/**
 * RepairFlowPage
 *
 * Version pleine page du flux réparation (remplace la modale).
 * Etapes: Vidéo -> Résolution.
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import {
  MediaManager,
  MediaData,
  VideoRecorder,
  VideoMetadata,
  videoToMediaData,
} from '@/components/media';
import { uploadMedia } from '@/lib/services/media-upload';

interface RepairFlowProps {
  incidentId: string;
  techId: string;
  gpsPosition?: { lat: number; lng: number } | null;
  problemNumber: number;
  cycleNumber: number;
  hypothesis: string;
  onVideoSubmit: (videoUrl: string) => Promise<void>;
  onResolutionAnswer: (resolved: boolean) => Promise<void>;
  onClose?: () => void;
}

type RepairStep = 'video' | 'resolution';

export function RepairFlowPage({
  incidentId,
  techId,
  gpsPosition,
  problemNumber,
  cycleNumber,
  hypothesis,
  onVideoSubmit,
  onResolutionAnswer,
  onClose,
}: RepairFlowProps) {
  const showDebugTools = useShowDebugTools();
  const [step, setStep] = useState<RepairStep>('video');
  const [showVideoRecorder, setShowVideoRecorder] = useState(false);
  const [videos, setVideos] = useState<MediaData[]>([]);
  const [uploading, setUploading] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleStartVideoRecording = () => setShowVideoRecorder(true);

  const handleVideoRecordingComplete = async (videoBlob: Blob, metadata: VideoMetadata) => {
    if (!mountedRef.current) return;
    setUploading(true);
    try {
      const result = await uploadMedia(videoBlob, {
        type: 'video',
        incidentId,
        techId,
        category: 'repair',
        metadata: {
          gps: metadata.gps,
          timestamp: metadata.timestamp,
          duration: metadata.duration,
        },
      });

      if (!result.success || !result.url) {
        throw new Error(result.error || 'Upload failed');
      }

      const mediaData = videoToMediaData(videoBlob, {
        timestamp: metadata.timestamp,
        gps: metadata.gps,
        duration: metadata.duration,
        size: videoBlob.size,
      });
      mediaData.url = result.url;
      if (mountedRef.current) {
        setVideos([mediaData]);
      }
    } catch (error) {
      console.error('❌ Error uploading video:', error);
      alert('Erreur upload vidéo');
    } finally {
      if (mountedRef.current) {
        setUploading(false);
        setShowVideoRecorder(false);
      }
    }
  };

  const handleVideoRecorderCancel = () => setShowVideoRecorder(false);

  const handleSubmitVideo = async () => {
    if (videos.length === 0) {
      alert('Enregistre la vidéo de réparation avant de continuer');
      return;
    }
    setSubmitting(true);
    try {
      await onVideoSubmit(videos[0].url);
      setStep('resolution');
    } catch (error) {
      console.error('❌ Error submitting repair video:', error);
      alert(`Erreur: ${error instanceof Error ? error.message : 'Échec soumission vidéo'}`);
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handleResolution = async (resolved: boolean) => {
    if (!mountedRef.current || answering) return;
    setAnswering(true);
    try {
      await onResolutionAnswer(resolved);
    } catch (error) {
      console.error('Error submitting resolution answer:', error);
      alert('Erreur lors de la soumission');
    } finally {
      if (mountedRef.current) {
        setAnswering(false);
      }
    }
  };

  if (showVideoRecorder) {
    return (
      <div className="min-h-screen bg-slate-900">
        <VideoRecorder
          onRecordingComplete={handleVideoRecordingComplete}
          onCancel={handleVideoRecorderCancel}
          minDuration={30}
          maxDuration={300}
          gpsPosition={gpsPosition}
          label={`Réparation - Problème #${problemNumber}`}
        />
      </div>
    );
  }

  const steps: { id: RepairStep; label: string }[] = [
    { id: 'video', label: 'Vidéo réparation' },
    { id: 'resolution', label: 'Résolution' },
  ];

  const activeIndex = steps.findIndex((s) => s.id === step);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-4xl p-6 space-y-6">
        <header className="flex items-center justify-between gap-4 sticky top-0 bg-slate-50 py-2 z-10">
          <div>
            <p className="text-xs uppercase text-slate-500">Réparation • Problème #{problemNumber}</p>
            <h1 className="text-xl font-semibold text-slate-900">Cycle #{cycleNumber}</h1>
            <p className="text-sm text-slate-600">Hypothèse: {hypothesis || '---'}</p>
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
            return (
              <div key={s.id} className="flex items-center gap-2">
                <button
                  onClick={() => setStep(s.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isDone
                      ? 'bg-green-100 text-green-700'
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

        {step === 'video' && (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-green-900 mb-2">🎥 Vidéo réparation (30-90s)</p>
              <div className="space-y-1 text-xs text-green-800">
                <p>Explique dans la vidéo :</p>
                <ul className="list-disc list-inside ml-2 space-y-0.5">
                  <li>Pièce/action appliquée</li>
                  <li>Numéros de pièces utilisées</li>
                  <li>Étapes de ta réparation</li>
                </ul>
              </div>
            </div>

            {uploading && (
              <div className="border border-dashed border-blue-300 rounded-lg p-3 text-sm text-blue-700 bg-blue-50 text-center">
                ⏳ Téléversement de la vidéo...
              </div>
            )}

            <MediaManager
              medias={videos}
              onMediasChange={setVideos}
              onCapture={handleStartVideoRecording}
              captureLabel="Enregistrer vidéo (30-90s)"
              allowMultiple={false}
              maxItems={1}
            />

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-3 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmitVideo}
                disabled={submitting}
                className="px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Envoi...' : 'Continuer'}
              </button>
            </div>
          </div>
        )}

        {step === 'resolution' && (
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-amber-900 mb-2">🔎 Problème résolu ?</p>
              <p className="text-xs text-amber-800">
                Si OUI → Photos finales en phase finalisation. Si NON → Nouveau cycle diagnostic.
              </p>
            </div>

            {showDebugTools && (
              <div className="bg-purple-50 border-2 border-purple-300 rounded-lg p-3 text-xs font-mono space-y-1">
                <div className="font-bold text-purple-900 mb-2">🐛 Debug Panel</div>
                <div>step: <span className="font-bold">{step}</span></div>
                <div>showVideoRecorder: <span className="font-bold text-blue-600">{showVideoRecorder.toString()}</span></div>
                <div>videos.length: <span className="font-bold">{videos.length}</span></div>
                <div>uploading: <span className="font-bold text-amber-600">{uploading.toString()}</span></div>
                <div>answering: <span className="font-bold text-amber-600">{answering.toString()}</span></div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleResolution(false)}
                disabled={answering}
                className="py-6 bg-red-600 hover:bg-red-700 disabled:bg-slate-400 text-white rounded-lg font-semibold text-lg transition-colors"
              >
                ✖️ NON
              </button>
              <button
                onClick={() => handleResolution(true)}
                disabled={answering}
                className="py-6 bg-green-600 hover:bg-green-700 disabled:bg-slate-400 text-white rounded-lg font-semibold text-lg transition-colors"
              >
                ✅ OUI
              </button>
            </div>

            <div className="text-xs text-center text-slate-500">
              {answering ? '⏳ Traitement...' : 'Les photos requises seront prises en finalisation.'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
