'use client';

/**
 * MediaManager Component
 * 
 * Gère une collection de médias avec preview grid et actions complètes
 * Utilisé dans les modals pour gérer photos/vidéos/audio avant soumission
 */

import { useState } from 'react';
import { MediaItem, MediaData } from './MediaItem';
import { MediaViewer } from './MediaViewer';
import { nanoid } from 'nanoid';

interface MediaManagerProps {
  medias: MediaData[];
  onMediasChange: (medias: MediaData[]) => void;
  onCapture: () => void; // Ouvrir la capture (photo/vidéo/audio)
  captureLabel: string; // "Prendre Photo", "Enregistrer Vidéo", etc.
  allowMultiple?: boolean;
  maxItems?: number;
}

export function MediaManager({
  medias,
  onMediasChange,
  onCapture,
  captureLabel,
  allowMultiple = true,
  maxItems = 10,
}: MediaManagerProps) {
  const [viewingMedia, setViewingMedia] = useState<MediaData | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const handleUpdate = (id: string, updates: Partial<MediaData>) => {
    const updated = medias.map(m => 
      m.id === id ? { ...m, ...updates } : m
    );
    onMediasChange(updated);
  };

  const handleDelete = (id: string) => {
    if (confirm('Supprimer ce média?')) {
      const filtered = medias.filter(m => m.id !== id);
      onMediasChange(filtered);
    }
  };

  const handleReplace = (id: string) => {
    setReplacingId(id);
    onCapture();
  };

  const handleView = (media: MediaData) => {
    setViewingMedia(media);
  };

  const canAddMore = medias.length < maxItems;

  return (
    <div className="space-y-4">
      {/* Media Grid */}
      {medias.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {medias.map((media) => (
            <MediaItem
              key={media.id}
              media={media}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              onReplace={handleReplace}
              onView={handleView}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {medias.length === 0 && (
        <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
          <div className="text-slate-400 text-4xl mb-2">📁</div>
          <p className="text-slate-600 text-sm">Aucun média capturé</p>
        </div>
      )}

      {/* Add Button */}
      {canAddMore && (
        <button
          onClick={onCapture}
          className="w-full px-4 py-3 border-2 border-dashed border-blue-300 hover:border-blue-400 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium transition-colors"
        >
          + {captureLabel}
        </button>
      )}

      {!allowMultiple && medias.length > 0 && (
        <p className="text-xs text-center text-slate-500">
          Maximum 1 média pour cette étape
        </p>
      )}

      {medias.length >= maxItems && (
        <p className="text-xs text-center text-amber-600">
          Maximum {maxItems} médias atteint
        </p>
      )}

      {/* Media Viewer */}
      <MediaViewer 
        media={viewingMedia} 
        onClose={() => setViewingMedia(null)} 
      />
    </div>
  );
}

/**
 * Helper: Convert CapturedPhoto to MediaData
 */
export function photoToMediaData(photo: any): MediaData {
  return {
    id: nanoid(),
    type: 'photo',
    url: photo.preview,
    label: photo.label,
    blob: photo.blob,
    timestamp: photo.metadata.timestamp,
    metadata: {
      gps: photo.metadata.gps,
      size: photo.metadata.size,
    },
  };
}

/**
 * Helper: Convert video blob to MediaData
 */
export function videoToMediaData(blob: Blob, metadata: any): MediaData {
  return {
    id: nanoid(),
    type: 'video',
    url: URL.createObjectURL(blob),
    blob: blob,
    timestamp: metadata.timestamp,
    metadata: {
      gps: metadata.gps,
      duration: metadata.duration,
      size: metadata.size,
    },
  };
}

/**
 * Helper: Convert audio blob to MediaData
 */
export function audioToMediaData(blob: Blob, metadata: any): MediaData {
  return {
    id: nanoid(),
    type: 'audio',
    url: URL.createObjectURL(blob),
    blob: blob,
    timestamp: new Date(metadata.timestamp),
    metadata: {
      duration: metadata.duration,
      size: blob.size,
    },
  };
}
