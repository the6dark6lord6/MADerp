'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  PhotoCapture,
  type CapturedPhoto,
  type PhotoMetadata,
} from '@/components/media/PhotoCapture';
import {
  VideoRecorder,
  type VideoMetadata,
} from '@/components/media/VideoRecorder';
import {
  AudioRecorder,
  type AudioMetadata,
} from '@/components/media/AudioRecorder';

export type CaptureMode = 'photo' | 'video' | 'audio';

export interface CaptureMetadata {
  timestamp: Date;
  gps?: { lat: number; lng: number } | null;
  duration?: number;
  size?: number;
  width?: number;
  height?: number;
  mimeType?: string;
}

export interface MediaReadyEvent {
  type: CaptureMode;
  blob: Blob;
  url: string;
  metadata: CaptureMetadata;
  label?: string;
  clientId?: string;
}

interface CaptureOverlayProps {
  open: boolean;
  mode: CaptureMode;
  onClose: () => void;
  onMediaReady: (payload: MediaReadyEvent) => void;
  gpsPosition?: { lat: number; lng: number } | null;
  label?: string;
  requiredPhotoLabels?: string[];
  minPhotos?: number;
  maxPhotos?: number;
  videoDuration?: {
    min?: number;
    max?: number;
  };
  autoStart?: boolean;
  autoSubmit?: boolean;
}

function mapPhotoMetadata(metadata: PhotoMetadata, blob: Blob): CaptureMetadata {
  return {
    timestamp: metadata.timestamp,
    gps: metadata.gps,
    size: metadata.size,
    width: metadata.width,
    height: metadata.height,
    mimeType: blob.type || 'image/jpeg',
  };
}

function mapVideoMetadata(metadata: VideoMetadata, blob: Blob): CaptureMetadata {
  return {
    timestamp: metadata.timestamp,
    gps: metadata.gps,
    duration: metadata.duration,
    size: blob.size,
    mimeType: blob.type || 'video/webm',
  };
}

function mapAudioMetadata(metadata: AudioMetadata, blob: Blob): CaptureMetadata {
  return {
    timestamp: new Date(metadata.timestamp),
    gps: metadata.gps,
    duration: metadata.duration,
    size: blob.size,
    mimeType: blob.type || 'audio/webm',
  };
}

export function CaptureOverlay({
  open,
  mode,
  onClose,
  onMediaReady,
  gpsPosition,
  label = 'Capture media',
  requiredPhotoLabels,
  minPhotos = 1,
  maxPhotos = 1,
  videoDuration,
  autoStart = false,
  autoSubmit = false,
}: CaptureOverlayProps) {
  const blockNavigationLabel = useMemo(
    () => `${label} en cours`,
    [label],
  );

  // Block back/popstate and beforeunload while capture is open
  useEffect(() => {
    if (!open) return;

    const handlePopState = (event: PopStateEvent) => {
      event.preventDefault();
      window.history.pushState({ capture: true }, '', window.location.href);
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = blockNavigationLabel;
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.history.pushState({ capture: true }, '', window.location.href);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [blockNavigationLabel, open]);

  const handlePhotosComplete = useCallback(
    (photos: CapturedPhoto[]) => {
      const first = photos[0];
      if (!first) {
        onClose();
        return;
      }

      onMediaReady({
        type: 'photo',
        blob: first.blob,
        url: first.preview,
        metadata: mapPhotoMetadata(first.metadata, first.blob),
        label: first.label,
        clientId: first.clientId,
      });
      onClose();
    },
    [onClose, onMediaReady],
  );

  const handleVideoComplete = useCallback(
    (videoBlob: Blob, metadata: VideoMetadata) => {
      const url = URL.createObjectURL(videoBlob);
      onMediaReady({
        type: 'video',
        blob: videoBlob,
        url,
        metadata: mapVideoMetadata(metadata, videoBlob),
      });
      onClose();
    },
    [onClose, onMediaReady],
  );

  const handleAudioComplete = useCallback(
    (audioBlob: Blob, metadata: AudioMetadata) => {
      const url = URL.createObjectURL(audioBlob);
      onMediaReady({
        type: 'audio',
        blob: audioBlob,
        url,
        metadata: mapAudioMetadata(metadata, audioBlob),
      });
      onClose();
    },
    [onClose, onMediaReady],
  );

  if (!open) {
    return null;
  }

  const content = (() => {
    switch (mode) {
      case 'photo':
        return (
          <PhotoCapture
            onPhotosComplete={handlePhotosComplete}
            onCancel={onClose}
            gpsPosition={gpsPosition}
            label={label}
            requiredLabels={requiredPhotoLabels}
            minPhotos={minPhotos}
            maxPhotos={maxPhotos}
            autoStart={autoStart}
            autoSubmitOnCapture={autoSubmit}
          />
        );
      case 'video':
        return (
          <VideoRecorder
            onRecordingComplete={handleVideoComplete}
            onCancel={onClose}
            gpsPosition={gpsPosition}
            label={label}
            minDuration={videoDuration?.min ?? 30}
            maxDuration={videoDuration?.max ?? 180}
            autoStart={autoStart}
            autoSubmitOnStop={autoSubmit}
          />
        );
      case 'audio':
        return (
          <AudioRecorder
            onRecordingComplete={handleAudioComplete}
            onCancel={onClose}
            label={label}
            minDuration={videoDuration?.min ?? 10}
            maxDuration={videoDuration?.max ?? 180}
            autoStart={autoStart}
          />
        );
      default:
        return null;
    }
  })();

  return createPortal(
    <div
      className="fixed inset-0 z-[2000] bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div className="absolute inset-0 bg-slate-900 text-white">
        <div className="absolute top-4 right-4 z-[2001] flex items-center gap-3">
          <div className="rounded-full bg-slate-800/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-200 border border-slate-700">
            Capture active
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-600 bg-slate-800/90 px-3 py-1.5 text-sm font-semibold text-white shadow-lg hover:bg-slate-700 transition"
          >
            Quitter
          </button>
        </div>
        {content}
      </div>
    </div>,
    document.body,
  );
}
