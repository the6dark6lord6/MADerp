/**
 * DiagnosticModal Component
 * 
 * Modal SIMPLE pour phase diagnostic
 * Seule action: Enregistrer vidéo hypothèse (30-90s)
 */

'use client';

import { useState } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { BaseModal } from './BaseModal';
import { VideoRecorder, VideoMetadata, MediaManager, MediaData, videoToMediaData } from '@/components/media';
import { uploadMedia } from '@/lib/services/media-upload';

interface DiagnosticModalProps {
  isOpen: boolean;
  onClose?: () => void;
  problemNumber: number;
  cycleNumber: number;
  problemDescription: string;
  incidentId: string;
  techId: string;
  gpsPosition?: { lat: number; lng: number } | null;
  onVideoSubmit: (videoUrl: string) => Promise<void>;
}

export function DiagnosticModal({
  isOpen,
  onClose,
  problemNumber,
  cycleNumber,
  problemDescription,
  incidentId,
  techId,
  gpsPosition,
  onVideoSubmit,
}: DiagnosticModalProps) {
  const showDebugTools = useShowDebugTools();
  const [showRecorder, setShowRecorder] = useState(false);
  const [videos, setVideos] = useState<MediaData[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleStartRecording = () => {
    setShowRecorder(true);
  };

  const handleRecorderCancel = () => {
    setShowRecorder(false);
  };

  const handleRecordingComplete = async (videoBlob: Blob, metadata: VideoMetadata) => {
    console.log('🎥 DiagnosticModal: Starting video upload');
    setUploading(true);
    try {
      // Upload video
      const result = await uploadMedia(videoBlob, {
        type: 'video',
        incidentId,
        techId,
        category: 'diagnostic',
        metadata: {
          gps: metadata.gps,
          timestamp: metadata.timestamp,
          duration: metadata.duration,
        },
      });

      if (result.success && result.url) {
        // Create MediaData object
        const mediaData = videoToMediaData(videoBlob, {
          timestamp: metadata.timestamp,
          gps: metadata.gps,
          duration: metadata.duration,
          size: videoBlob.size,
        });
        mediaData.url = result.url; // Use uploaded URL
        
        setVideos([mediaData]); // Replace existing (only 1 video for diagnostic)
        console.log('✓ Video uploaded:', result.url);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('❌ Error uploading video:', error);
      alert('Erreur lors du téléversement de la vidéo');
    } finally {
      setUploading(false);
      setShowRecorder(false); // Fermer après upload complet (succès ou erreur)
    }
  };

  const handleSubmit = async () => {
    if (videos.length === 0) {
      return;
    }

    setSubmitting(true);
    try {
      await onVideoSubmit(videos[0].url);
      // Modal will close and repair modal will open automatically
    } catch (error) {
      console.error('Error submitting diagnostic video:', error);
    } finally {
      setSubmitting(false);
    }
  };

  // Si en mode enregistrement vidéo, afficher VideoRecorder plein écran
  if (showRecorder) {
    return (
      <div className="fixed inset-0 z-50 bg-black">
        <VideoRecorder
          onRecordingComplete={handleRecordingComplete}
          onCancel={handleRecorderCancel}
          minDuration={30}
          maxDuration={300}
          gpsPosition={gpsPosition}
          label={`Diagnostic - Problème #${problemNumber}`}
        />
      </div>
    );
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Diagnostic - Problème #${problemNumber}`}
      icon="🔍"
      size="md"
      closable={true} // Can close - pool timer continues
    >
      <div className="space-y-4">
        {/* Cycle Info */}
        {cycleNumber > 1 && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <p className="text-sm text-orange-900 font-medium">
              🔄 Tentative #{cycleNumber}
            </p>
            <p className="text-xs text-orange-700 mt-1">
              Les tentatives précédentes n'ont pas résolu le problème
            </p>
          </div>
        )}

        {/* Problem Description */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500 mb-1">Problème signalé</p>
          <p className="text-base font-semibold text-slate-900">
            {problemDescription}
          </p>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm font-semibold text-blue-900 mb-2">
            📹 Vidéo Hypothèse Requise (30-90 secondes)
          </p>
          <div className="space-y-1 text-xs text-blue-800">
            <p>Explique dans la vidéo:</p>
            <ul className="list-disc list-inside ml-2 space-y-0.5">
              <li>Quelle est ton hypothèse?</li>
              <li>Pourquoi tu penses que c'est ça?</li>
              <li>Qu'est-ce que tu vas tester?</li>
              <li>Quelles pièces/outils tu vas utiliser?</li>
            </ul>
          </div>
        </div>

        {/* Video Manager */}
        {uploading ? (
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
            <div className="text-blue-600 text-5xl mb-3 animate-pulse">⏳</div>
            <p className="text-sm text-blue-700 font-medium">
              Téléversement en cours...
            </p>
          </div>
        ) : (
          <MediaManager
            medias={videos}
            onMediasChange={setVideos}
            onCapture={handleStartRecording}
            captureLabel="Enregistrer Vidéo (30-90s)"
            allowMultiple={false}
            maxItems={1}
          />
        )}

        {/* Important Note */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <span className="flex-shrink-0">💡</span>
            <div className="text-xs text-amber-900">
              <p className="font-semibold mb-1">Raisonnement Professionnel</p>
              <p>
                Cette vidéo documente ton expertise et protège contre les contestations.
                Explique clairement ton raisonnement technique.
              </p>
            </div>
          </div>
        </div>

        {/* Debug: Skip Video */}
        {showDebugTools && (
          <button
            onClick={async () => {
              const debugUrl = 'debug-diagnostic-video.mp4';
              const debugVideo = videoToMediaData(new Blob(), {
                timestamp: new Date(),
                gps: gpsPosition,
                duration: 45,
                size: 1000000,
              });
              debugVideo.url = debugUrl;
              setVideos([debugVideo]);
              await onVideoSubmit(debugUrl);
            }}
            disabled={submitting}
            className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors text-sm"
          >
            🧪 Debug: Skip Vidéo Diagnostic
          </button>
        )}

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={videos.length === 0 || submitting}
          className="w-full px-4 py-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? '⏳ Envoi...' : 
           videos.length > 0 ? '✅ Soumettre Hypothèse → Réparation' :
           '📹 Enregistrer vidéo d\'abord'}
        </button>

        {/* Footer */}
        <div className="text-xs text-center text-slate-500">
          Après soumission → Modal Réparation s'ouvrira automatiquement
        </div>
      </div>
    </BaseModal>
  );
}
