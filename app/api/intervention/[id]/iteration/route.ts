/**
 * POST /api/intervention/[id]/iteration
 * 
 * Soumet une itération diagnostic-réparation
 * - Sauvegarde dans diagnostic_repair_iteration
 * - Met à jour pool context
 * - Crée incident_event
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { diagnosticRepairIteration, incident, incidentEvent } from '@/db/schema';
import { nanoid } from 'nanoid';
import { eq } from 'drizzle-orm';
import {
  createInitialContext,
  hydrateInterventionContext,
  type InterventionContext,
} from '@/lib/services/intervention-state-machine';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;
    const body = await request.json();
    const {
      techId: techIdOverride,
      iterationNumber,
      hypothesis,
      hypothesisVideoUrl,
      hypothesisPhotoUrls,
      mode,
      testDescription,
      testOutcome,
      testNotes,
      durationMinutes,
    } = body;

    // Validation
    if (!iterationNumber || !hypothesis || !mode) {
      return NextResponse.json(
        { error: 'Missing required fields: iterationNumber, hypothesis, mode' },
        { status: 400 }
      );
    }

    if (!['diagnostic', 'repair'].includes(mode)) {
      return NextResponse.json(
        { error: 'Mode must be "diagnostic" or "repair"' },
        { status: 400 }
      );
    }

    const incidentRecord = await assertIncidentAccess(incidentId, session);

    const iterationTechId = techIdOverride ?? session.user.id;
    if (iterationTechId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Créer l'itération
    const iterationId = nanoid();
    const now = new Date();
    
    const normalizedPhotoUrls =
      Array.isArray(hypothesisPhotoUrls)
        ? (hypothesisPhotoUrls as string[]).filter((url) => typeof url === 'string' && url.trim().length > 0)
        : null;

    const newIteration = {
      id: iterationId,
      incidentId,
      techId: iterationTechId,
      iterationNumber,
      hypothesis,
      hypothesisVideoUrl: hypothesisVideoUrl || null,
      hypothesisPhotoUrls: normalizedPhotoUrls && normalizedPhotoUrls.length > 0 ? normalizedPhotoUrls : null,
      mode,
      testDescription: testDescription || null,
      testOutcome: testOutcome || 'in_progress',
      testNotes: testNotes || null,
      startTime: now,
      endTime: durationMinutes ? new Date(now.getTime() + durationMinutes * 60 * 1000) : null,
      durationMinutes: durationMinutes || null,
      createdAt: now,
    };

    await db.insert(diagnosticRepairIteration).values(newIteration);

    // Créer incident event
    await db.insert(incidentEvent).values({
      id: nanoid(),
      incidentId,
      userId: iterationTechId,
      eventType: mode === 'diagnostic' ? 'COMMENT_ADDED' : 'STATUS_CHANGED',
      timestamp: now,
      contentText: `${mode.toUpperCase()}: ${hypothesis}`,
      metadata: JSON.stringify({
        iterationNumber,
        mode,
        testOutcome,
        durationMinutes,
      }),
    });

    // Si vidéo soumise, marquer dans state context
    if (hypothesisVideoUrl) {
      let stateContext: InterventionContext;
      
      if (incidentRecord.stateContext) {
        stateContext = hydrateInterventionContext(
          JSON.parse(incidentRecord.stateContext as string)
        );
      } else {
        stateContext = createInitialContext(incidentId);
      }

      stateContext.deliverablesSubmitted = stateContext.deliverablesSubmitted || {
        acceptance: false,
        assessment: false,
        diagnostic: false,
        repair: false,
        finalization: false,
      };
      stateContext.deliverablesSubmitted.poolVideo = true;

      await db
        .update(incident)
        .set({ stateContext: JSON.stringify(stateContext) })
        .where(eq(incident.id, incidentId));
    }

    return NextResponse.json({
      success: true,
      iteration: {
        id: iterationId,
        iterationNumber,
        hypothesis,
        mode,
        testOutcome,
        createdAt: now,
      },
    });

  } catch (error) {
    if (error instanceof IncidentNotFoundError) {
      return NextResponse.json(
        { error: 'Incident not found' },
        { status: 404 }
      );
    }
    if (error instanceof IncidentForbiddenError) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }
    if (error instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('Iteration submission error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/intervention/[id]/iteration
 * 
 * Récupère toutes les itérations d'une intervention
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;

    await assertIncidentAccess(incidentId, session);

    const iterations = await db
      .select()
      .from(diagnosticRepairIteration)
      .where(eq(diagnosticRepairIteration.incidentId, incidentId))
      .orderBy(diagnosticRepairIteration.iterationNumber);

    return NextResponse.json({
      success: true,
      iterations: iterations.map(it => ({
        id: it.id,
        iterationNumber: it.iterationNumber,
        hypothesis: it.hypothesis,
        mode: it.mode,
        testOutcome: it.testOutcome,
        testDescription: it.testDescription,
        durationMinutes: it.durationMinutes,
        hypothesisVideoUrl: it.hypothesisVideoUrl,
        hypothesisPhotoUrls: Array.isArray(it.hypothesisPhotoUrls)
          ? it.hypothesisPhotoUrls
          : [],
        createdAt: it.createdAt,
      })),
    });

  } catch (error) {
    if (error instanceof IncidentNotFoundError) {
      return NextResponse.json(
        { error: 'Incident not found' },
        { status: 404 }
      );
    }
    if (error instanceof IncidentForbiddenError) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }
    if (error instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('Get iterations error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
