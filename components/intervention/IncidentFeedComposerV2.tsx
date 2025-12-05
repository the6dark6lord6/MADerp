'use client';

import { FormEvent, useState, useRef, DragEvent } from 'react';
import { uploadMedia } from '@/lib/services/media-upload';
import Image from 'next/image';

type VisibilityRole = 'tech' | 'dispatcher' | 'admin' | 'client';

interface IncidentFeedComposerProps {
  incidentId: string;
  authorId: string;
  authorRole: VisibilityRole;
  defaultVisibility?: VisibilityRole[];
  placeholder?: string;
  title?: string;
  submitLabel?: string;
  className?: string;
  onPosted?: () => void | Promise<void>;
}

const rolePlaceholders: Record<VisibilityRole, string> = {
  tech: '💬 Partager une mise à jour terrain...',
  dispatcher: '📡 Donner une instruction...',
  admin: '👤 Ajouter une note...',
  client: '🏢 Envoyer un commentaire...',
};

const roleColors: Record<VisibilityRole, { bg: string; text: string; border: string }> = {
  tech: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  dispatcher: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  admin: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
  client: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
};

interface FilePreview {
  file: File;
  preview: string;
  type: 'image' | 'video' | 'audio' | 'other';
}

export function IncidentFeedComposerV2({
  incidentId,
  authorId,
  authorRole,
  defaultVisibility = ['tech', 'dispatcher', 'admin'],
  placeholder,
  title,
  submitLabel = '📤 Envoyer',
  className,
  onPosted,
}: IncidentFeedComposerProps) {
  const [message, setMessage] = useState('');
  const [filePreviews, setFilePreviews] = useState<FilePreview[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const roleColor = roleColors[authorRole];

  // Auto-resize textarea
  const handleTextChange = (value: string) => {
    setMessage(value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  // Handle files
  const handleFiles = (files: FileList) => {
    const newPreviews: FilePreview[] = [];

    Array.from(files).forEach((file) => {
      const mime = file.type;
      let type: FilePreview['type'] = 'other';

      if (mime.startsWith('image/')) type = 'image';
      else if (mime.startsWith('video/')) type = 'video';
      else if (mime.startsWith('audio/')) type = 'audio';

      // Create preview URL for images and videos
      const preview = type === 'image' || type === 'video' ? URL.createObjectURL(file) : '';

      newPreviews.push({ file, preview, type });
    });

    setFilePreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeFile = (index: number) => {
    setFilePreviews((prev) => {
      const updated = [...prev];
      // Revoke object URL
      if (updated[index].preview) {
        URL.revokeObjectURL(updated[index].preview);
      }
      updated.splice(index, 1);
      return updated;
    });
  };

  // Drag and drop handlers
  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!message.trim() && filePreviews.length === 0) {
      setError('Ajoute un message ou des fichiers.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const attachments: Array<Record<string, unknown>> = [];

      // Upload files
      for (const preview of filePreviews) {
        const mediaType = preview.type === 'image' ? 'photo' : preview.type;
        const uploadType: 'photo' | 'video' | 'audio' =
          mediaType === 'video' ? 'video' : mediaType === 'audio' ? 'audio' : 'photo';

        const result = await uploadMedia(preview.file, {
          type: uploadType,
          incidentId,
          techId: authorId,
          category: 'feed',
          metadata: {
            filename: preview.file.name,
            size: preview.file.size,
          },
        });

        if (result.success && result.url) {
          attachments.push({
            type: preview.type,
            url: result.url,
            name: preview.file.name,
          });
        } else {
          throw new Error(result.error || `Upload failed for ${preview.file.name}`);
        }
      }

      // Post to feed
      const payload: any = {
        entryType: 'note',
        contentText: message.trim(),
      };

      if (attachments.length > 0) {
        payload.attachments = attachments;
      }
      if (defaultVisibility?.length) {
        payload.visibility = defaultVisibility;
      }

      const response = await fetch(`/api/intervention/${incidentId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error || 'Publication impossible');
      }

      // Reset form
      setMessage('');
      setFilePreviews((prev) => {
        prev.forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
        return [];
      });
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }

      if (onPosted) {
        await onPosted();
      }
    } catch (err: any) {
      setError(err.message ?? 'Erreur lors de la publication.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={
        className ||
        `bg-white rounded-xl border-2 ${isDragging ? 'border-blue-400 bg-blue-50' : roleColor.border} shadow-sm transition-all`
      }
    >
      {/* Header */}
      {title && (
        <div className={`px-4 py-3 border-b ${roleColor.border} ${roleColor.bg}`}>
          <div className="flex items-center justify-between">
            <h4 className={`text-sm font-semibold ${roleColor.text}`}>{title}</h4>
            <span className={`text-xs ${roleColor.text} opacity-70 capitalize`}>
              {authorRole}
            </span>
          </div>
        </div>
      )}

      <div className="p-4 space-y-3">
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={placeholder ?? rolePlaceholders[authorRole]}
          className="w-full border-0 focus:outline-none text-sm resize-none bg-transparent"
          rows={2}
          disabled={submitting}
          style={{ minHeight: '60px', maxHeight: '200px' }}
        />

        {/* File Previews */}
        {filePreviews.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            {filePreviews.map((preview, index) => (
              <div
                key={index}
                className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 group"
              >
                {preview.type === 'image' && (
                  <Image
                    src={preview.preview}
                    alt={preview.file.name}
                    fill
                    sizes="120px"
                    className="object-cover"
                    unoptimized
                  />
                )}
                {preview.type === 'video' && (
                  <video src={preview.preview} className="w-full h-full object-cover" />
                )}
                {preview.type === 'audio' && (
                  <div className="w-full h-full bg-blue-50 flex items-center justify-center">
                    <svg
                      className="w-8 h-8 text-blue-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
                      />
                    </svg>
                  </div>
                )}
                {preview.type === 'other' && (
                  <div className="w-full h-full bg-slate-100 flex items-center justify-center">
                    <svg
                      className="w-8 h-8 text-slate-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                )}

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-red-600"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>

                {/* File name tooltip */}
                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-60 text-white text-xs p-1 truncate opacity-0 group-hover:opacity-100 transition-opacity">
                  {preview.file.name}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Drag & Drop Overlay */}
        {isDragging && (
          <div className="absolute inset-0 bg-blue-50 border-2 border-dashed border-blue-400 rounded-xl flex items-center justify-center z-10">
            <div className="text-center">
              <svg
                className="w-12 h-12 text-blue-600 mx-auto mb-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
              <p className="text-blue-700 font-medium">Dépose tes fichiers ici</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg">
            <span className="text-red-600 text-sm">⚠️ {error}</span>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2">
          {/* Attach files button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={submitting}
            className="p-2 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50 group"
            title="Joindre des fichiers"
          >
            <svg
              className="w-5 h-5 text-slate-600 group-hover:text-slate-900"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
              />
            </svg>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
            className="hidden"
            disabled={submitting}
          />

          {/* Character count */}
          <span className="text-xs text-slate-400">
            {message.length > 0 && `${message.length} caractères`}
          </span>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={submitting || (!message.trim() && filePreviews.length === 0)}
          className={`
            px-4 py-2 rounded-lg font-medium text-sm transition-all
            ${
              submitting || (!message.trim() && filePreviews.length === 0)
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 active:scale-95'
            }
          `}
        >
          {submitting ? (
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Envoi...
            </span>
          ) : (
            submitLabel
          )}
        </button>
      </div>
    </form>
  );
}
