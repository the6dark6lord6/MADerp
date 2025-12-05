'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface DraftSnapshot<TForm, TMedia = unknown> {
  form: TForm;
  medias?: TMedia[];
  draftId?: string;
  incidentId?: string;
  updatedAt: string; // ISO string
}

interface DraftPersistenceOptions<TForm, TMedia> {
  storageKey: string;
  draftId?: string;
  incidentId?: string;
  debounceMs?: number;
  loadRemote?: (draftId: string) => Promise<DraftSnapshot<TForm, TMedia> | null>;
  saveRemote?: (snapshot: DraftSnapshot<TForm, TMedia>) => Promise<void>;
}

type SavePayload<TForm, TMedia> = {
  form: TForm;
  medias?: TMedia[];
};

function nowIso() {
  return new Date().toISOString();
}

function parseLocal<TForm, TMedia>(
  storageKey: string,
): DraftSnapshot<TForm, TMedia> | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw) as DraftSnapshot<TForm, TMedia>;
  } catch (error) {
    console.warn('Draft parse failed', error);
    return null;
  }
}

function writeLocal<TForm, TMedia>(
  storageKey: string,
  snapshot: DraftSnapshot<TForm, TMedia> | null,
) {
  if (typeof localStorage === 'undefined') return;
  try {
    if (snapshot) {
      localStorage.setItem(storageKey, JSON.stringify(snapshot));
    } else {
      localStorage.removeItem(storageKey);
    }
  } catch (error) {
    console.warn('Draft write failed', error);
  }
}

/**
 * Persist form + media draft locally (and optionally to backend) with debounce.
 */
export function useDraftPersistence<TForm, TMedia = unknown>({
  storageKey,
  draftId,
  incidentId,
  debounceMs = 1000,
  loadRemote,
  saveRemote,
}: DraftPersistenceOptions<TForm, TMedia>) {
  const [restored, setRestored] = useState<DraftSnapshot<TForm, TMedia> | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Restore from local/remote on mount
  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      const localDraft = parseLocal<TForm, TMedia>(storageKey);
      let candidate = localDraft;

      const remoteKey = draftId ?? incidentId;
      if (loadRemote && remoteKey) {
        try {
          const remoteDraft = await loadRemote(remoteKey);
          if (remoteDraft) {
            const localUpdatedAt = localDraft ? new Date(localDraft.updatedAt).getTime() : 0;
            const remoteUpdatedAt = new Date(remoteDraft.updatedAt).getTime();
            candidate = remoteUpdatedAt > localUpdatedAt ? remoteDraft : candidate;
          }
        } catch (error) {
          console.warn('Remote draft load failed', error);
        }
      }

      if (!cancelled && candidate) {
        setRestored(candidate);
        setLastSavedAt(new Date(candidate.updatedAt));
      }
      if (!cancelled) {
        setRestoring(false);
      }
    };

    restore();
    return () => {
      cancelled = true;
    };
  }, [draftId, incidentId, loadRemote, storageKey]);

  const saveNow = useCallback(
    async (payload: SavePayload<TForm, TMedia>) => {
      const effectiveDraftId = draftId ?? incidentId;
      const snapshot: DraftSnapshot<TForm, TMedia> = {
        form: payload.form,
        medias: payload.medias,
        draftId: effectiveDraftId,
        incidentId,
        updatedAt: nowIso(),
      };

      writeLocal(storageKey, snapshot);
      if (mountedRef.current) {
        setLastSavedAt(new Date(snapshot.updatedAt));
      }

      if (saveRemote && effectiveDraftId) {
        try {
          await saveRemote(snapshot);
        } catch (error) {
          console.warn('Remote draft save failed', error);
        }
      }

      return snapshot;
    },
    [draftId, incidentId, saveRemote, storageKey],
  );

  const saveDraft = useCallback(
    (payload: SavePayload<TForm, TMedia>) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        saveNow(payload);
      }, debounceMs);
    },
    [debounceMs, saveNow],
  );

  const clearDraft = useCallback(() => {
    writeLocal(storageKey, null);
    setRestored(null);
  }, [storageKey]);

  return {
    restored,
    restoring,
    lastSavedAt,
    saveDraft,
    saveNow,
    clearDraft,
  };
}
