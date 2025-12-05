/**
 * Media Upload Service
 *
 * Uploads photos/videos/audio to the backend and stores metadata in DB.
 * Includes offline queue support for retries when network fails.
 */

import { nanoid } from 'nanoid';

export interface MediaUploadOptions {
  type: 'video' | 'photo' | 'audio';
  incidentId: string;
  techId: string;
  category?: string;
  jobId?: string;
  stepKey?: string;
  variant?: 'preview' | 'quality';
  priority?: 'low' | 'normal' | 'high';
  metadata?: Record<string, unknown>;
  onProgress?: (percent: number) => void;
  originalFilename?: string;
}

export interface MediaUploadResult {
  success: boolean;
  mediaId?: string;
  url?: string;
  filename?: string;
  size?: number;
  error?: string;
}

interface UploadFlags {
  skipQueue?: boolean;
}

export async function uploadMedia(
  file: Blob,
  options: MediaUploadOptions,
  flags: UploadFlags = {},
): Promise<MediaUploadResult> {
  const originalFilename =
    options.originalFilename ||
    ((file as File).name ? (file as File).name : `${options.type}-${Date.now()}.bin`);

  const optionsWithFilename: MediaUploadOptions = {
    ...options,
    originalFilename,
  };

  try {
    const formData = new FormData();
    formData.append('file', file, originalFilename);
    formData.append('incidentId', options.incidentId);
    formData.append('techId', options.techId);
    formData.append('type', options.type);
    if (options.category) {
      formData.append('category', options.category);
    }
    if (options.jobId) {
      formData.append('jobId', options.jobId);
    }
    if (options.stepKey) {
      formData.append('stepKey', options.stepKey);
    }
    if (options.variant) {
      formData.append('variant', options.variant);
    }
    if (options.priority) {
      formData.append('priority', options.priority);
    }
    if (options.metadata) {
      formData.append('metadata', JSON.stringify(options.metadata));
    }
    formData.append('originalFilename', originalFilename);

    const response = await fetch('/api/media/upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || `Upload failed (${response.status})`);
    }

    const result = await response.json();
    options.onProgress?.(100);

    return {
      success: true,
      mediaId: result.mediaId,
      url: result.url,
      filename: result.filename,
      size: result.size,
    };
  } catch (error) {
    console.error('Media upload error:', error);
    if (!flags.skipQueue) {
      await queueForOfflineSync(file, optionsWithFilename);
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed',
    };
  }
}

/**
 * Queue media upload for later retry when offline.
 */
async function queueForOfflineSync(
  file: Blob,
  options: MediaUploadOptions,
): Promise<void> {
  if (typeof indexedDB === 'undefined') {
    console.warn('IndexedDB not available, cannot queue media upload.');
    return;
  }

  try {
    const { onProgress: _ignore, ...optionsSafe } = options;
    const db = await openOfflineDB();
    const transaction = db.transaction(['offline_media'], 'readwrite');
    const store = transaction.objectStore('offline_media');

    await store.add({
      id: nanoid(),
      file,
      options: optionsSafe,
      queuedAt: new Date().toISOString(),
      retryCount: 0,
    });

    console.info('Media queued for offline sync:', options.originalFilename);
  } catch (err) {
    console.error('Failed to queue media for offline sync:', err);
  }
}

async function openOfflineDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('mad_crm_offline', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains('offline_media')) {
        db.createObjectStore('offline_media', { keyPath: 'id' });
      }
    };
  });
}

/**
 * Process queued uploads, retrying each item.
 */
export async function processOfflineQueue(): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  if (typeof indexedDB === 'undefined') {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  try {
    const db = await openOfflineDB();
    const transaction = db.transaction(['offline_media'], 'readonly');
    const store = transaction.objectStore('offline_media');

    const items = await new Promise<any[]>((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    let succeeded = 0;
    let failed = 0;

    for (const item of items) {
      try {
        const result = await uploadMedia(item.file, item.options, { skipQueue: true });
        if (result.success) {
          const deleteTx = db.transaction(['offline_media'], 'readwrite');
          deleteTx.objectStore('offline_media').delete(item.id);
          succeeded++;
        } else {
          item.retryCount++;
          if (item.retryCount >= 5) {
            const deleteTx = db.transaction(['offline_media'], 'readwrite');
            deleteTx.objectStore('offline_media').delete(item.id);
            failed++;
          }
        }
      } catch (err) {
        console.error('Failed to process queued media item:', err);
        failed++;
      }
    }

    return {
      processed: items.length,
      succeeded,
      failed,
    };
  } catch (error) {
    console.error('Failed to process offline media queue:', error);
    return { processed: 0, succeeded: 0, failed: 0 };
  }
}
