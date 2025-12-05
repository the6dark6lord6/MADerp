/**
 * POST /api/intervention/[id]/submit-logbook
 * 
 * Marque le logbook comme soumis dans le context
 * (Pour MVP, juste un flag - Phase 4 aura le vrai logbook avec données)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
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

    // Récupérer l'incident
    const existingIncident = await assertIncidentAccess(incidentId, session);

    // Récupérer le contexte
    let context: InterventionContext;
    
    if (existingIncident.stateContext) {
      context = hydrateInterventionContext(
        JSON.parse(existingIncident.stateContext as string)
      );
    } else {
      return NextResponse.json(
        { error: 'No state context found' },
        { status: 400 }
      );
    }

    // Marquer logbook comme soumis
    context.logbookSubmitted = true;

    // Sauvegarder
    await db
      .update(incident)
      .set({
        stateContext: JSON.stringify(context),
      })
      .where(eq(incident.id, incidentId));

    console.info(`✅ Logbook marked as submitted for incident ${incidentId}`);

    return NextResponse.json({
      success: true,
      logbookSubmitted: true,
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
    console.error('Error submitting logbook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
