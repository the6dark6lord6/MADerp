'use client';

import { FormEvent, useState } from 'react';
import { uploadMedia } from '@/lib/services/media-upload';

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
  tech: 'Partager une mise a jour terrain...',
  dispatcher: 'Donner une instruction ou une mise a jour...',
  admin: 'Ajouter une note operationnelle...',
  client: 'Envoyer un commentaire...',
};

export function IncidentFeedComposer({
  incidentId,
  authorId,
  authorRole,
  defaultVisibility = ['tech', 'dispatcher', 'admin'],
  placeholder,
  title = 'Ajouter une note',
  submitLabel = 'Publier',
  className,
  onPosted,
}: IncidentFeedComposerProps) {
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputKey, setInputKey] = useState(0);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!message.trim() && (!files || files.length === 0)) {
      setError('Ajoute un message ou des pieces jointes.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const attachments: Array<Record<string, unknown>> = [];

      if (files) {
        for (const file of Array.from(files)) {
          const mime = file.type;
          const mediaType = mime.startsWith('video')
            ? 'video'
            : mime.startsWith('audio')
            ? 'audio'
            : 'photo';

          const result = await uploadMedia(file, {
            type: mediaType === 'photo' ? 'photo' : mediaType,
            incidentId,
            techId: authorId,
            category: 'feed',
            metadata: {
              filename: file.name,
              size: file.size,
            },
          });

          if (result.success && result.url) {
            attachments.push({
              type: mediaType,
              url: result.url,
              name: file.name,
            });
          } else if (!result.success && result.error) {
            throw new Error(result.error);
          }
        }
      }

      const payload: Record<string, unknown> = {
        entryType: 'note',
        contentText: message || undefined,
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
        const message = data?.error || 'Publication impossible';
        throw new Error(message);
      }

      setMessage('');
      setFiles(null);
      setInputKey((key) => key + 1);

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
      className={
        className ??
        'bg-white rounded-lg border border-slate-200 p-4 space-y-3'
      }
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <span className="text-xs text-slate-500 capitalize">{authorRole}</span>
      </div>

      <textarea
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder={placeholder ?? rolePlaceholders[authorRole]}
        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        rows={3}
        disabled={submitting}
      />

      <div>
        <input
          key={inputKey}
          type="file"
          multiple
          accept="image/*,video/*,audio/*"
          onChange={(event) => setFiles(event.target.files)}
          className="text-xs text-slate-500"
          disabled={submitting}
        />
      </div>

      {error && (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
        >
          {submitting ? 'Envoi...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
