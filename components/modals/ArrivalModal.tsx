/**
 * ArrivalModal Component
 *
 * Prompt arrivée sur site - Phase 1 documentation
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { BaseModal } from './BaseModal';
import { PhotoCapture, CapturedPhoto, MediaManager, MediaData, photoToMediaData } from '@/components/media';
import { uploadMedia } from '@/lib/services/media-upload';

interface ArrivalModalProps {
  isOpen: boolean;
  onClose: () => void;
  incidentId: string;
  techId: string;
  gpsPosition?: { lat: number; lng: number } | null;
  onSubmit: (data: ArrivalData) => Promise<void>;
}

export interface ArrivalData {
  problemDescription: string;
  photos: string[]; // Array of uploaded photo URLs
  laterRequested: boolean;
}

export function ArrivalModal({
  isOpen,
  onClose,
  incidentId,
  techId,
  gpsPosition,
  onSubmit,
}: ArrivalModalProps) {
  const showDebugTools = useShowDebugTools();
  const [photos, setPhotos] = useState<MediaData[]>([]);
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const uploadedPhotoIds = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);

  // Track mount status to guard async setState
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Reset local state when the modal closes
  useEffect(() => {
    if (!isOpen) {
      setShowPhotoCapture(false);
      setUploading(false);
      setSubmitting(false);
      setPhotos([]);
      uploadedPhotoIds.current.clear();
    }
  }, [isOpen]);

  const handleLater = () => {
    onClose();
    // TODO: Set reminder for 5 minutes
  };

  const handleStartPhotos = () => {
    if (!mountedRef.current) return;
    setShowPhotoCapture(true);
  };

  const uploadSinglePhoto = async (photo: CapturedPhoto) => {
    if (uploadedPhotoIds.current.has(photo.clientId)) {
      return null;
    }

    const result = await uploadMedia(photo.blob, {
      type: 'photo',
      incidentId,
      techId,
      category: 'arrival',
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
      uploadedPhotoIds.current.add(photo.clientId);
      return mediaData;
    }

    throw new Error(result.error || 'Upload failed');
  };

  const handleLivePhotoCaptured = async (photo: CapturedPhoto) => {
    try {
      if (!mountedRef.current) return;
      setUploading(true);
      const mediaData = await uploadSinglePhoto(photo);
      if (mediaData && mountedRef.current) {
        setPhotos((prev) => [...prev, mediaData]);
      }
    } catch (error) {
      console.error('❌ ArrivalModal live upload error:', error);
    } finally {
      if (mountedRef.current) {
        setUploading(false);
      }
    }
  };

  const handlePhotoCaptureComplete = async (capturedPhotos: CapturedPhoto[]) => {
    console.log('📸 ArrivalModal: Starting upload of', capturedPhotos.length, 'photos');
    if (!mountedRef.current) return;
    setUploading(true);

    try {
      const uploadedMedias: MediaData[] = [];

      for (const photo of capturedPhotos) {
        if (uploadedPhotoIds.current.has(photo.clientId)) {
          console.log('↩️ ArrivalModal: Skipping already uploaded photo:', photo.clientId);
          continue;
        }

        console.log('📸 Uploading photo:', photo.label);
        const mediaData = await uploadSinglePhoto(photo);
        if (mediaData) {
          uploadedMedias.push(mediaData);
          console.log('✔ Photo uploaded:', mediaData.url);
        }
      }

      if (uploadedMedias.length > 0 && mountedRef.current) {
        setPhotos((prev) => [...prev, ...uploadedMedias]);
      }
      console.log('✔ All photos uploaded, closing PhotoCapture');
      if (mountedRef.current) {
        setShowPhotoCapture(false); // Retour au modal après upload complet
      }
    } catch (error) {
      console.error('❌ Error uploading photos:', error);
      alert('Erreur lors du téléversement des photos');
      if (mountedRef.current) {
        setShowPhotoCapture(false); // Retour au modal même en cas d'erreur
      }
    } finally {
      if (mountedRef.current) {
        setUploading(false);
      }
    }
  };

  const handlePhotoCaptureCancel = () => {
    if (!mountedRef.current) return;
    setShowPhotoCapture(false);
  };

  const submitArrival = async (photoUrls: string[]) => {
    if (!mountedRef.current) return;
    setSubmitting(true);
    try {
      await onSubmit({
        problemDescription: '',
        photos: photoUrls,
        laterRequested: false,
      });
      onClose();
    } catch (error) {
      console.error('Failed to submit arrival data:', error);
      alert('Erreur lors de la soumission');
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handleSubmit = async () => {
    const hasAllCorners =
      photos.some((p) => p.label === 'Coin Avant Gauche') &&
      photos.some((p) => p.label === 'Coin Avant Droit') &&
      photos.some((p) => p.label === 'Coin Arrière Gauche') &&
      photos.some((p) => p.label === 'Coin Arrière Droit');

    if (!hasAllCorners) {
      alert('Les 4 coins (Avant/Arrière Gauche/Droite) sont requis avant de soumettre');
      return;
    }

    await submitArrival(photos.map((photo) => photo.url));
  };

  // If capturing photos, show full-screen photo capture
  if (showPhotoCapture) {
    return (
      <div className="fixed inset-0 z-50 bg-black">
        <PhotoCapture
          onPhotosComplete={handlePhotoCaptureComplete}
          onCancel={handlePhotoCaptureCancel}
          onPhotoCaptured={handleLivePhotoCaptured}
          minPhotos={4}
          maxPhotos={10}
          gpsPosition={gpsPosition}
          label="Photos arrivée"
          requiredLabels={[
            'Coin Avant Gauche',
            'Coin Avant Droit',
            'Coin Arrière Gauche',
            'Coin Arrière Droit',
          ]}
        />
      </div>
    );
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Arrivé sur site!"
      icon="🚚"
      size="md"
      closable={true}
    >
      <div className="space-y-4">
        {/* Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="text-sm text-blue-900 font-medium">
            ⏱️ 15 minutes allouées (+ 5min tolérance)
          </div>
          <div className="text-xs text-blue-700 mt-1">
            Documentation initiale pour protection légale
          </div>
        </div>

        {uploading && (
          <div className="border border-dashed border-blue-300 rounded-lg p-3 text-sm text-blue-700 bg-blue-50 text-center">
            ⬆️ Téléversement des photos...
          </div>
        )}

        <MediaManager
          medias={photos}
          onMediasChange={setPhotos}
          onCapture={handleStartPhotos}
          captureLabel="Prendre photos d'arrivée"
          maxItems={10}
        />

        {showDebugTools && (
          <button
            onClick={() => {
              const debugUrls = ['debug-vin.jpg', 'debug-odo.jpg', 'debug-unite.jpg', 'debug-damage.jpg'];
              const debugLabels = ['Coin Avant Gauche', 'Coin Avant Droit', 'Coin Arrière Gauche', 'Coin Arrière Droit'];
              setPhotos(
                debugUrls.map((url, idx) => ({
                  id: `debug-${idx}`,
                  type: 'photo',
                  url,
                  label: debugLabels[idx] || 'Debug',
                  timestamp: new Date(),
                  metadata: {},
                }))
              );
            }}
            className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors text-sm"
          >
            🧪 Debug: Remplir photos
          </button>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleLater}
            className="px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
          >
            Plus tard
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || photos.length < 4}
            className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Envoi...' : 'Soumettre (4 coins requis)'}
          </button>
        </div>

        <div className="text-xs text-center text-slate-500">
          Minimum 4 photos: Coins Avant/Arrière Gauche/Droite
        </div>
      </div>
    </BaseModal>
  );
}
