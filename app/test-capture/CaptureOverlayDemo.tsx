'use client';

import { useState } from 'react';
import {
  CaptureOverlay,
  type CaptureMode,
  type MediaReadyEvent,
} from '@/components/capture';
import { useUploadQueue } from '@/lib/hooks/useUploadQueue';
import { useNavigationGuards } from '@/lib/hooks/useNavigationGuards';

interface CaptureOverlayDemoProps {
  incidentId: string;
  techId: string;
}

export function CaptureOverlayDemo({ incidentId, techId }: CaptureOverlayDemoProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<CaptureMode>('photo');

  const {
    items,
    enqueue,
    hasPending,
    isUploading,
    hasFailures,
    retry,
    remove,
  } = useUploadQueue();

  useNavigationGuards({
    isDirty: hasPending || hasFailures,
    hasActiveUploads: isUploading,
    captureOpen: open,
    message: 'Uploads en cours, confirmer avant de quitter.',
  });

  const handleMediaReady = (payload: MediaReadyEvent) => {
    enqueue({
      file: payload.blob,
      options: {
        type: payload.type === 'video' ? 'video' : payload.type === 'audio' ? 'audio' : 'photo',
        incidentId,
        techId,
        metadata: payload.metadata as unknown as Record<string, unknown>,
      },
      clientId: payload.clientId,
      label: payload.label,
      phase: 'demo',
    });
  };

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-4 text-sm text-slate-100">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => {
            setMode('photo');
            setOpen(true);
          }}
          className="rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow hover:bg-blue-500"
        >
          Ajouter photo
        </button>
        <button
          onClick={() => {
            setMode('video');
            setOpen(true);
          }}
          className="rounded-md bg-green-600 px-3 py-2 text-xs font-semibold text-white shadow hover:bg-green-500"
        >
          Ajouter video
        </button>
        <button
          onClick={() => {
            setMode('audio');
            setOpen(true);
          }}
          className="rounded-md bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow hover:bg-amber-500"
        >
          Ajouter audio
        </button>
      </div>

      <p className="mt-3 text-slate-300">
        File sequentielle avec progress / retry. Soumission finale a bloquer tant que statut
        &quot;uploading&quot; ou &quot;queued-offline&quot;.
      </p>

      <div className="mt-3 space-y-2">
        {items.length === 0 && (
          <div className="rounded border border-slate-700 bg-slate-900/40 px-3 py-2 text-slate-400">
            Aucun media en attente.
          </div>
        )}
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between rounded border border-slate-700 bg-slate-900/60 px-3 py-2"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase text-slate-200">
                {item.label || item.options.type} · {item.status}
              </div>
              <div className="text-[11px] text-slate-400">
                Progression: {Math.round(item.progress)}% · Tentatives: {item.attempts}
              </div>
              {item.error && (
                <div className="text-[11px] text-amber-400">Erreur: {item.error}</div>
              )}
            </div>
            <div className="flex gap-2">
              {item.status === 'failed' && (
                <button
                  onClick={() => retry(item.id)}
                  className="rounded-md border border-amber-500 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
                >
                  Retenter
                </button>
              )}
              {item.status !== 'uploading' && (
                <button
                  onClick={() => remove(item.id)}
                  className="rounded-md border border-slate-600 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  Supprimer
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <CaptureOverlay
        open={open}
        mode={mode}
        onClose={() => setOpen(false)}
        onMediaReady={handleMediaReady}
        label="Capture plein ecran"
        requiredPhotoLabels={mode === 'photo' ? ['VIN'] : undefined}
      />
    </div>
  );
}
