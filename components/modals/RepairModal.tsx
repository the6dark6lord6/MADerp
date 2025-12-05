/**
 * RepairModal (simplified)
 *
 * Phase réparation : capture vidéo + question résolu (pas de photos ici).
 * Les photos sont prises en finalisation (4 coins + réparations).
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { BaseModal } from './BaseModal';
import { MediaManager, MediaData, VideoRecorder, VideoMetadata, videoToMediaData } from '@/components/media';
import { uploadMedia } from '@/lib/services/media-upload';

interface RepairModalProps {
  isOpen: boolean;
  onClose?: () => void;
  problemNumber: number;
  cycleNumber: number;
  hypothesis: string;
  incidentId: string;
  techId: string;
  gpsPosition?: { lat: number; lng: number } | null;
  onVideoSubmit: (videoUrl: string) => Promise<void>;
  onResolutionAnswer: (resolved: boolean) => Promise<void>;
}

export function RepairModal({
  isOpen,
  onClose,
  problemNumber,
  cycleNumber,
  hypothesis,
  incidentId,
  techId,
  gpsPosition,
  onVideoSubmit,
  onResolutionAnswer,
}: RepairModalProps) {
  const showDebugTools = useShowDebugTools();
  const [step, setStep] = useState<'video' | 'resolution'>('video');
  const [showVideoRecorder, setShowVideoRecorder] = useState(false);
  const [videos, setVideos] = useState<MediaData[]>([]);
  const [uploading, setUploading] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  const wasOpenRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Reset state on true open/close transitions
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      setStep('video');
      setShowVideoRecorder(false);
      setVideos([]);
      setUploading(false);
      setAnswering(false);
      setSubmitting(false);
      setTransitioning(false);
    }
  }, [isOpen]);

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
      setVideos([mediaData]);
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
      alert('Enregistre la Vidéo de réparation avant de continuer');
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
      setSubmitting(false);
    }
  };

  const handleResolution = async (resolved: boolean) => {
    if (transitioning) return;
    setTransitioning(true);
    setAnswering(true);
    try {
      await onResolutionAnswer(resolved);
    } catch (error) {
      console.error('Error submitting resolution answer:', error);
      alert('Erreur lors de la soumission');
      setAnswering(false);
    } finally {
      setTransitioning(false);
    }
  };

  if (showVideoRecorder) {
    return (
      <div className="fixed inset-0 z-50 bg-black">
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

  const hasVideo = videos.length > 0;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`réparation - Problème #${problemNumber}`}
      icon="🛠️"
      size="md"
      closable={true}
    >
      <div className="space-y-4">
        {cycleNumber > 1 && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <p className="text-sm text-orange-900 font-medium">⚠️ Tentative #{cycleNumber}</p>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-xs text-blue-600 mb-1">Hypothèse diagnostique</p>
          <p className="text-sm font-medium text-blue-900">{hypothesis}</p>
        </div>

        {step === 'video' ? (
          <>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-green-900 mb-2">🎥 Vidéo réparation (30-90 secondes)</p>
              <div className="space-y-1 text-xs text-green-800">
                <p>Explique dans la Vidéo:</p>
                <ul className="list-disc list-inside ml-2 space-y-0.5">
                  <li>Quelle pièce/action tu appliques</li>
                  <li>Numéros de Pièces utilisées</li>
                  <li>Les étapes de ta réparation</li>
                </ul>
              </div>
            </div>

            {uploading && (
              <div className="border border-dashed border-blue-300 rounded-lg p-3 text-sm text-blue-700 bg-blue-50 text-center">
                ⬆️ téléversement de la Vidéo...
              </div>
            )}

            <MediaManager
              medias={videos}
              onMediasChange={setVideos}
              onCapture={handleStartVideoRecording}
              captureLabel="Enregistrer Vidéo (30-90s)"
              allowMultiple={false}
              maxItems={1}
            />

            {!hasVideo && (
              <p className="text-xs text-center text-slate-500">
                Vidéo requise avant de passer à la question de résolution
              </p>
            )}

            {showDebugTools && (
              <button
                onClick={async () => {
                  const debugUrl = 'debug-repair-video.mp4';
                  setVideos([
                    {
                      id: 'debug-video',
                      type: 'video',
                      url: debugUrl,
                      timestamp: new Date(),
                      metadata: { duration: 45 },
                    },
                  ]);
                  await onVideoSubmit(debugUrl);
                  setStep('resolution');
                }}
                disabled={submitting}
                className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors text-sm"
              >
                🧪 Debug: Skip Vidéo réparation
              </button>
            )}

            <button
              onClick={handleSubmitVideo}
              disabled={!hasVideo || submitting}
              className="w-full px-4 py-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '⏳ Soumission...' : '✅ Valider la video puis choisir l\'issue'}
            </button>
          </>
        ) : (
          <>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center">
              <div className="text-4xl mb-4">❓</div>
              <p className="text-lg font-semibold text-slate-900 mb-2">Choisis le résultat de la réparation</p>
              <p className="text-sm text-slate-600">
                - Reparation reussie: on passe au diagnostic du prochain bris (si dispo).
                <br />
                - Pas repare: retour diagnostic sur le même bris (tentative suivante).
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
                disabled={answering || transitioning}
                className="py-6 bg-red-600 hover:bg-red-700 disabled:bg-slate-400 text-white rounded-lg font-semibold text-sm transition-colors"
              >
                ❌ Soumettre video → Pas repare
                <div className="text-[11px] opacity-90 mt-1">(Retour DIAG, tentative suivante)</div>
              </button>
              <button
                onClick={() => handleResolution(true)}
                disabled={answering || transitioning}
                className="py-6 bg-green-600 hover:bg-green-700 disabled:bg-slate-400 text-white rounded-lg font-semibold text-sm transition-colors"
              >
                {transitioning ? '⏳ Traitement...' : '✅ Soumettre video → Reparation reussie'}
                <div className="text-[11px] opacity-90 mt-1">(Passer au bris suivant si dispo)</div>
              </button>
            </div>

            <div className="text-xs text-center text-slate-500">
              {answering ? '⏳ Traitement...' : 'Les photos requises seront prises en finalisation.'}
            </div>
          </>
        )}
      </div>
    </BaseModal>
  );
}
