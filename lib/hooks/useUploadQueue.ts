'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { nanoid } from 'nanoid';
import {
  uploadMedia,
  type MediaUploadOptions,
  type MediaUploadResult,
} from '@/lib/services/media-upload';

type UploadStatus =
  | 'pending'
  | 'uploading'
  | 'succeeded'
  | 'failed'
  | 'queued-offline'
  | 'canceled';

export interface UploadQueueItem {
  id: string;
  file: Blob;
  options: MediaUploadOptions;
  status: UploadStatus;
  progress: number;
  attempts: number;
  createdAt: number;
  error?: string;
  result?: MediaUploadResult;
  clientId?: string;
  label?: string;
  phase?: string;
  userOnProgress?: (percent: number) => void;
  onComplete?: (url: string) => Promise<void> | void;
}

interface EnqueueInput {
  file: Blob;
  options: MediaUploadOptions;
  clientId?: string;
  label?: string;
  phase?: string;
  onComplete?: (url: string) => Promise<void> | void;
}

const DB_NAME = 'mad_crm_upload_queue';
const STORE = 'queue_items';
const DB_VERSION = 1;

type PersistableItem = Omit<UploadQueueItem, 'options' | 'userOnProgress'> & {
  options: MediaUploadOptions;
};

function toPersistable(item: UploadQueueItem): PersistableItem {
  // Functions are not serializable; drop onProgress before writing
  const { onProgress, ...restOptions } = item.options;
  const { userOnProgress, onComplete, ...rest } = item;
  return {
    ...rest,
    options: restOptions,
  };
}

async function openQueueDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function persistQueue(items: UploadQueueItem[]) {
  const db = await openQueueDb();
  if (!db) return;

  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE], 'readwrite');
    const store = tx.objectStore(STORE);

    // Clear then repopulate to keep logic simple
    const clearReq = store.clear();
    clearReq.onerror = () => reject(clearReq.error);
    clearReq.onsuccess = () => {
      items.forEach((item) => store.put(toPersistable(item)));
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadQueue(): Promise<UploadQueueItem[]> {
  const db = await openQueueDb();
  if (!db) return [];

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE], 'readonly');
    const store = tx.objectStore(STORE);
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const items = (request.result as PersistableItem[]).map((item) => ({
        ...item,
        progress: item.progress ?? 0,
        attempts: item.attempts ?? 0,
        createdAt: item.createdAt ?? Date.now(),
        status: item.status ?? 'pending',
      }));
      resolve(items);
    };
  });
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function useUploadQueue() {
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const processingRef = useRef(false);
  const queueRef = useRef<UploadQueueItem[]>([]);

  // Restore queue from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    loadQueue()
      .then((restored) => {
        if (mounted && restored.length > 0) {
          setItems(restored);
          queueRef.current = restored;
        }
      })
      .catch((err) => console.warn('Upload queue restore failed', err));

    return () => {
      mounted = false;
    };
  }, []);

  // Keep ref in sync
  useEffect(() => {
    queueRef.current = items;
  }, [items]);

  // Persist queue for resilience
  useEffect(() => {
    persistQueue(items).catch((err) => console.warn('Upload queue persist failed', err));
  }, [items]);

  // Requeue offline items automatically when connection comes back
  useEffect(() => {
    const handleOnline = () => {
      setItems((prev) =>
        prev.map((item) =>
          item.status === 'queued-offline'
            ? { ...item, status: 'pending', error: undefined }
            : item,
        ),
      );
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  const updateItem = useCallback((id: string, updates: Partial<UploadQueueItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  }, []);

  const enqueue = useCallback(
    ({ file, options, clientId, label, phase, onComplete }: EnqueueInput): string => {
      const { onProgress: _userProgress, ...safeOptions } = options;
      const item: UploadQueueItem = {
        id: nanoid(),
        file,
        options: safeOptions,
        status: 'pending',
        progress: 0,
        attempts: 0,
        createdAt: Date.now(),
        clientId,
        label,
        phase,
        userOnProgress: options.onProgress,
        onComplete,
      };
      setItems((prev) => [...prev, item]);
      return item.id;
    },
    [],
  );

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const retry = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'pending',
              error: undefined,
            }
          : item,
      ),
    );
  }, []);

  const uploadNext = useCallback(async () => {
    if (processingRef.current) return;
    const next = queueRef.current.find(
      (item) => item.status === 'pending' || item.status === 'queued-offline',
    );
    if (!next) return;
    processingRef.current = true;

    const attempt = next.attempts + 1;
    updateItem(next.id, {
      status: 'uploading',
      attempts: attempt,
      error: undefined,
      progress: Math.max(5, next.progress),
    });

    // Minimal backoff for retries
    if (attempt > 1) {
      await delay(Math.min(30000, attempt * 2000));
    }

    const userOnProgress = next.userOnProgress;

    const handleProgress = (percent: number) => {
      updateItem(next.id, { progress: Math.min(99, Math.max(percent, 5)) });
      userOnProgress?.(percent);
    };

    try {
      const result = await uploadMedia(next.file, { ...next.options, onProgress: handleProgress });
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Upload failed');
      }

      updateItem(next.id, {
        status: 'succeeded',
        progress: 100,
        result,
      });
      if (next.onComplete) {
        try {
          await next.onComplete(result.url);
        } catch (err) {
          console.warn('onComplete hook failed', err);
        }
      }
    } catch (error) {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      updateItem(next.id, {
        status: offline ? 'queued-offline' : 'failed',
        error: error instanceof Error ? error.message : 'Upload failed',
        progress: offline ? next.progress : 0,
      });
    } finally {
      processingRef.current = false;
      // Kick off the next item on the next tick to avoid deep recursion
      setTimeout(uploadNext, 0);
    }
  }, [updateItem]);

  // Start processing when new items arrive
  useEffect(() => {
    if (processingRef.current) return;
    uploadNext();
  }, [items, uploadNext]);

  const hasPending = useMemo(
    () => items.some((item) => item.status === 'pending' || item.status === 'queued-offline'),
    [items],
  );
  const isUploading = useMemo(
    () => items.some((item) => item.status === 'uploading'),
    [items],
  );
  const hasFailures = useMemo(
    () => items.some((item) => item.status === 'failed'),
    [items],
  );

  return {
    items,
    enqueue,
    retry,
    remove,
    clear,
    hasPending,
    isUploading,
    hasFailures,
  };
}
