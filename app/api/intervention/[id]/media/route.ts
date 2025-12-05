/**
 * POST /api/intervention/[id]/media
 * Upsert phase media (assessing/diagnostic/repair/final) into stateContext to survive refresh.
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  hydrateInterventionContext,
  createInitialContext,
  type InterventionContext,
} from '@/lib/services/intervention-state-machine';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';

type PhaseKey = 'assessingPhotos' | 'diagnosticVideoUrl' | 'repairPhotos' | 'finalPhotos';

interface MediaPayload {
  phase: 'assessing' | 'diagnostic' | 'repair' | 'final';
  photos?: string[];
  videoUrl?: string | null;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;
    const body = (await request.json()) as MediaPayload;

    const existingIncident = await assertIncidentAccess(incidentId, session, {
      allowProposalAccess: true,
    });

    let context: InterventionContext;
    if (existingIncident.stateContext) {
      try {
        context = hydrateInterventionContext(
          JSON.parse(existingIncident.stateContext as string)
        );
      } catch {
        context = createInitialContext(incidentId, existingIncident.problems as any);
      }
    } else {
      context = createInitialContext(incidentId, existingIncident.problems as any);
    }

    // Upsert media by phase
    if (body.phase === 'assessing') {
      const list = Array.isArray(body.photos) ? body.photos : [];
      context.assessmentPhotos = list;
    }
    if (body.phase === 'diagnostic') {
      context.diagnosticVideoUrl = body.videoUrl || null;
    }
    if (body.phase === 'repair') {
      const list = Array.isArray(body.photos) ? body.photos : [];
      context.repairPhotoUrls = list;
      context.repairVideoUrl = body.videoUrl || null;
    }
    if (body.phase === 'final') {
      const list = Array.isArray(body.photos) ? body.photos : [];
      context.finalPhotos = list;
      if (body.videoUrl) {
        context.finalReport = body.videoUrl;
      }
    }

    await db
      .update(incident)
      .set({ stateContext: JSON.stringify(context) })
      .where(eq(incident.id, incidentId));

    return NextResponse.json({ success: true });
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
    console.error('Media persistence error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
