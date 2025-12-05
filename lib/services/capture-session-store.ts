/**
 * Capture session persistence (offline, reload-safe).
 * Stores per-job checklist state and media variants (preview/quality).
 */

export type CaptureStepStatus =
  | 'pending'
  | 'captured'
  | 'queued'
  | 'uploaded-preview'
  | 'uploaded-quality'
  | 'failed';

export interface CaptureStepState {
  stepKey: string;
  type: 'photo' | 'video' | 'audio';
  label?: string;
  required?: boolean;
  clientId?: string;
  status: CaptureStepStatus;
  previewMediaId?: string;
  qualityMediaId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CaptureSessionSnapshot {
  jobId: string;
  incidentId?: string;
  steps: CaptureStepState[];
  updatedAt: number;
}

const DB_NAME = 'mad_crm_capture_sessions';
const STORE = 'sessions';
const DB_VERSION = 1;

async function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'jobId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

export async function saveCaptureSession(snapshot: CaptureSessionSnapshot) {
  const db = await openDb();
  if (!db) return;

  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE], 'readwrite');
    const store = tx.objectStore(STORE);
    store.put(snapshot);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadCaptureSession(jobId: string): Promise<CaptureSessionSnapshot | null> {
  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE], 'readonly');
    const store = tx.objectStore(STORE);
    const request = store.get(jobId);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve((request.result as CaptureSessionSnapshot) ?? null);
  });
}

export async function clearCaptureSession(jobId: string) {
  const db = await openDb();
  if (!db) return;

  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE], 'readwrite');
    tx.objectStore(STORE).delete(jobId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
