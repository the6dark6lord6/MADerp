'use client';
/* eslint-disable @next/next/no-img-element */

/**
 * MediaViewer Component
 * 
 * Viewer plein écran pour photos, vidéos et audio
 */

import { MediaData } from './MediaItem';

interface MediaViewerProps {
  media: MediaData | null;
  onClose: () => void;
}

export function MediaViewer({ media, onClose }: MediaViewerProps) {
  if (!media) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-700 px-4 py-3 flex items-center justify-between">
        <div>
          <h3 className="text-white font-semibold">
            {media.type === 'photo' && '📸 Photo'}
            {media.type === 'video' && '📹 Vidéo'}
            {media.type === 'audio' && '🎤 Audio'}
          </h3>
          {media.title && (
            <p className="text-slate-400 text-sm">{media.title}</p>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        {media.type === 'photo' && (
          <img 
            src={media.url} 
            alt={media.title || 'Photo'} 
            className="max-w-full max-h-full object-contain"
          />
        )}
        
        {media.type === 'video' && (
          <video 
            src={media.url} 
            controls 
            autoPlay
            className="max-w-full max-h-full"
          />
        )}
        
        {media.type === 'audio' && (
          <div className="text-center">
            <div className="w-32 h-32 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-16 h-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <audio 
              src={media.url} 
              controls 
              autoPlay
              className="w-full max-w-md mx-auto"
            />
          </div>
        )}
      </div>

      {/* Footer Info */}
      {(media.comment || media.metadata) && (
        <div className="bg-slate-900 border-t border-slate-700 px-4 py-3">
          {media.comment && (
            <p className="text-slate-300 text-sm mb-2">{media.comment}</p>
          )}
          <div className="flex gap-4 text-xs text-slate-500">
            <span>{new Date(media.timestamp).toLocaleString('fr-CA')}</span>
            {media.metadata?.duration && (
              <span>Durée: {Math.floor(media.metadata.duration / 60)}:{(media.metadata.duration % 60).toString().padStart(2, '0')}</span>
            )}
            {media.metadata?.size && (
              <span>{(media.metadata.size / 1024 / 1024).toFixed(2)} MB</span>
            )}
            {media.metadata?.gps && (
              <span>📍 {media.metadata.gps.lat.toFixed(4)}, {media.metadata.gps.lng.toFixed(4)}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
