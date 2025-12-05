'use client';
/* eslint-disable @next/next/no-img-element */

/**
 * MediaItem Component
 * 
 * Affiche un média (photo, vidéo, audio) avec preview et actions:
 * - Preview/Thumbnail
 * - Titre/Commentaire éditable
 * - Supprimer
 * - Remplacer
 * - Voir en plein écran
 */

import { useState } from 'react';

export interface MediaData {
  id: string;
  type: 'photo' | 'video' | 'audio';
  url: string; // Data URL ou URL uploadée
  blob?: Blob; // Blob original
  label?: string; // Tag fonctionnel (VIN, Odomètre, Coin Avant Gauche, etc.)
  title?: string;
  comment?: string;
  timestamp: Date;
  metadata?: {
    gps?: { lat: number; lng: number } | null;
    duration?: number; // Pour vidéo/audio
    size?: number;
  };
}

interface MediaItemProps {
  media: MediaData;
  onUpdate: (id: string, updates: Partial<MediaData>) => void;
  onDelete: (id: string) => void;
  onReplace: (id: string) => void;
  onView: (media: MediaData) => void;
}

export function MediaItem({ media, onUpdate, onDelete, onReplace, onView }: MediaItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(media.title || '');
  const [comment, setComment] = useState(media.comment || '');

  const handleSaveMetadata = () => {
    onUpdate(media.id, { title, comment });
    setIsEditing(false);
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Preview/Thumbnail */}
      <div 
        className="relative aspect-video bg-slate-900 cursor-pointer group"
        onClick={() => onView(media)}
      >
        {media.type === 'photo' && (
          <img 
            src={media.url} 
            alt={media.title || 'Photo'} 
            className="w-full h-full object-cover"
          />
        )}
        
        {media.type === 'video' && (
          <>
            <video 
              src={media.url} 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/50 transition-colors">
              <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-900 ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
            </div>
            {media.metadata?.duration && (
              <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                {formatDuration(media.metadata.duration)}
              </div>
            )}
          </>
        )}
        
        {media.type === 'audio' && (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 to-purple-700">
            <svg className="w-16 h-16 text-white mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
            {media.metadata?.duration && (
              <div className="text-white text-sm">
                {formatDuration(media.metadata.duration)}
              </div>
            )}
          </div>
        )}

        {/* Type badge */}
        <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
          {media.type === 'photo' && '📸'}
          {media.type === 'video' && '📹'}
          {media.type === 'audio' && '🎤'}
          {media.type.charAt(0).toUpperCase() + media.type.slice(1)}
        </div>


        {media.label && (
          <div className="absolute top-2 right-2 bg-blue-600 text-white text-[11px] px-2 py-1 rounded font-semibold shadow">
            {media.label}
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity text-sm font-medium">
            👁️ Voir
          </span>
        </div>
      </div>

      {/* Metadata section */}
      <div className="p-3">
        {!isEditing ? (
          <div className="space-y-2">
            {/* Title */}
            {media.title && (
              <h4 className="font-semibold text-slate-900 text-sm">{media.title}</h4>
            )}
            
            {/* Comment */}
            {media.comment && (
              <p className="text-slate-600 text-xs">{media.comment}</p>
            )}

            {/* Info */}
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>{new Date(media.timestamp).toLocaleString('fr-CA', { 
                month: 'short', 
                day: 'numeric', 
                hour: '2-digit', 
                minute: '2-digit' 
              })}</span>
              {media.metadata?.size && (
                <span>{formatSize(media.metadata.size)}</span>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setIsEditing(true)}
                className="flex-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors"
              >
                ✏️ Modifier
              </button>
              <button
                onClick={() => onReplace(media.id)}
                className="flex-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-xs font-medium transition-colors"
              >
                🔄 Remplacer
              </button>
              <button
                onClick={() => onDelete(media.id)}
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded text-xs font-medium transition-colors"
              >
                🗑️
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Title input */}
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre (optionnel)"
              className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {/* Comment textarea */}
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Commentaire (optionnel)"
              rows={2}
              className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {/* Save/Cancel */}
            <div className="flex gap-2">
              <button
                onClick={handleSaveMetadata}
                className="flex-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium transition-colors"
              >
                ✅ Enregistrer
              </button>
              <button
                onClick={() => {
                  setTitle(media.title || '');
                  setComment(media.comment || '');
                  setIsEditing(false);
                }}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-medium transition-colors"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
