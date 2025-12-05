import { type CaptureSessionSnapshot } from '@/lib/services/capture-session-store';

/**
 * Client-side helper to submit a capture session snapshot to the backend.
 * The backend is responsible for idempotence and associating with the mission/incident.
 */
export async function submitCaptureSession(snapshot: CaptureSessionSnapshot) {
  const response = await fetch('/api/mission/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(snapshot),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || `Submit failed (${response.status})`);
  }

  return response.json();
}
