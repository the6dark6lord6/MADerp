import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';
import { db } from '@/lib/db';
import { missionCaptureSnapshot, type MissionCaptureStep } from '@/db/schema';

type SnapshotPayload = {
  jobId: string;
  incidentId: string;
  steps: MissionCaptureStep[];
  updatedAt: number; // seconds
};

const ALLOWED_STATUSES: MissionCaptureStep['status'][] = [
  'pending',
  'captured',
  'queued',
  'uploaded-preview',
  'uploaded-quality',
  'failed',
];
const STATUS_OK_FOR_REQUIRED = new Set(['queued', 'uploaded-preview', 'uploaded-quality']);
const ALLOWED_TYPES = new Set(['photo', 'video', 'audio']);

function normalizeStep(raw: any): MissionCaptureStep | null {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.stepKey !== 'string' || typeof raw.type !== 'string') return null;
  if (!ALLOWED_TYPES.has(raw.type)) return null;

  const statusValue =
    typeof raw.status === 'string' && ALLOWED_STATUSES.includes(raw.status as MissionCaptureStep['status'])
      ? (raw.status as MissionCaptureStep['status'])
      : 'queued';

  const updatedAt =
    typeof raw.updatedAt === 'number'
      ? Math.floor(raw.updatedAt / 1000)
      : Math.floor(Date.now() / 1000);
  const createdAt =
    typeof raw.createdAt === 'number'
      ? Math.floor(raw.createdAt / 1000)
      : undefined;

  return {
    stepKey: raw.stepKey.trim(),
    type: raw.type as MissionCaptureStep['type'],
    status: statusValue,
    label: typeof raw.label === 'string' ? raw.label : null,
    required: typeof raw.required === 'boolean' ? raw.required : true,
    clientId: typeof raw.clientId === 'string' ? raw.clientId : null,
    previewMediaId: typeof raw.previewMediaId === 'string' ? raw.previewMediaId : null,
    qualityMediaId: typeof raw.qualityMediaId === 'string' ? raw.qualityMediaId : null,
    createdAt,
    updatedAt,
  };
}

function validateSnapshot(body: any): SnapshotPayload | null {
  if (!body || typeof body !== 'object') return null;
  if (typeof body.jobId !== 'string' || body.jobId.trim().length === 0) return null;
  if (!Array.isArray(body.steps) || body.steps.length === 0) return null;

  const steps: MissionCaptureStep[] = [];
  for (const raw of body.steps) {
    const normalized = normalizeStep(raw);
    if (normalized) {
      steps.push(normalized);
    }
  }

  if (steps.length === 0) return null;

  const updatedAt =
    typeof body.updatedAt === 'number'
      ? Math.floor(body.updatedAt / 1000)
      : Math.floor(Date.now() / 1000);

  const incidentId =
    typeof body.incidentId === 'string' && body.incidentId.trim().length > 0
      ? body.incidentId.trim()
      : body.jobId.trim();

  return {
    jobId: body.jobId.trim(),
    incidentId,
    steps,
    updatedAt,
  };
}

/**
 * Mission snapshot submission
 * Persists the latest snapshot per jobId in DB (mission_capture_snapshot table).
 */
export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    const body = await request.json();
    const snapshot = validateSnapshot(body);

    if (!snapshot) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    if (
      snapshot.jobId.includes('..') ||
      snapshot.jobId.includes('/') ||
      snapshot.jobId.includes('\\') ||
      snapshot.incidentId.includes('..') ||
      snapshot.incidentId.includes('/') ||
      snapshot.incidentId.includes('\\')
    ) {
      return NextResponse.json({ error: 'Invalid identifiers' }, { status: 400 });
    }

    await assertIncidentAccess(snapshot.incidentId, session, { allowUnassigned: true });

    const requiredSteps = snapshot.steps.filter((s) => s.required !== false);
    const targetSteps = requiredSteps.length > 0 ? requiredSteps : snapshot.steps;
    const invalidRequired = targetSteps.filter((s) => !STATUS_OK_FOR_REQUIRED.has(s.status));
    if (invalidRequired.length > 0) {
      return NextResponse.json(
        {
          error: 'Required steps are not ready for submission',
          missing: invalidRequired.map((s) => ({ stepKey: s.stepKey, status: s.status })),
        },
        { status: 400 },
      );
    }

    const [existing] = await db
      .select()
      .from(missionCaptureSnapshot)
      .where(eq(missionCaptureSnapshot.jobId, snapshot.jobId))
      .limit(1);

    const shouldReplace = !existing || snapshot.updatedAt >= (existing.updatedAt ?? 0);

    if (shouldReplace) {
      if (existing) {
        await db
          .update(missionCaptureSnapshot)
          .set({
            incidentId: snapshot.incidentId,
            submittedBy: session.user.id,
            steps: snapshot.steps,
            updatedAt: snapshot.updatedAt,
          })
          .where(eq(missionCaptureSnapshot.jobId, snapshot.jobId));
      } else {
        await db.insert(missionCaptureSnapshot).values({
          jobId: snapshot.jobId,
          incidentId: snapshot.incidentId,
          submittedBy: session.user.id,
          steps: snapshot.steps,
          updatedAt: snapshot.updatedAt,
        });
      }
    }

    return NextResponse.json({
      success: true,
      stored: shouldReplace,
      jobId: snapshot.jobId,
      incidentId: snapshot.incidentId,
      stepsCount: snapshot.steps.length,
    });
  } catch (error) {
    if (error instanceof IncidentNotFoundError) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }
    if (error instanceof IncidentForbiddenError) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Mission submit error', error);
    return NextResponse.json(
      { error: 'Failed to submit mission snapshot' },
      { status: 500 },
    );
  }
}
