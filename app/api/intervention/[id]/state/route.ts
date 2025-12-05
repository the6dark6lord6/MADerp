/**
 * GET /api/intervention/[id]/state
 * 
 * Récupère l'état actuel de la state machine pour une intervention
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  createInitialContext,
  calculatePoolProgress,
  getPoolPrompt,
  hydrateInterventionContext,
  isPoolState,
  calculatePoolElapsed,
  normalizeProblems,
  type InterventionContext,
} from '@/lib/services/intervention-state-machine';
import { db } from '@/lib/db';
import { incident } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';

function parseIncidentProblems(raw: any): any[] {
  if (!raw) return [];
  try {
    if (Array.isArray(raw)) return raw;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Failed to parse incident problems', err);
    return [];
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;

    const existingIncident = await assertIncidentAccess(incidentId, session, {
      allowProposalAccess: true,
    });

    const incidentProblems = parseIncidentProblems(existingIncident.problems);
    let context: InterventionContext;
    let contextDirty = false;

    if (existingIncident.stateContext) {
      try {
        context = hydrateInterventionContext(
          JSON.parse(existingIncident.stateContext as string)
        );
      } catch (parseError) {
        console.error(
          'State context parse error for incident',
          incidentId,
          parseError,
        );
        context = createInitialContext(incidentId, incidentProblems);
        contextDirty = true;
      }
    } else {
      context = createInitialContext(incidentId, incidentProblems);
      contextDirty = true;
    }

    if (!context.problems || context.problems.length === 0) {
      context.problems = incidentProblems;
      contextDirty = true;
    }
    const normalizedProblems = normalizeProblems(
      context.problems,
      context.problemDescription || existingIncident.problemNature
    );
    context.problems = normalizedProblems;
    contextDirty = true;
    if (!context.currentProblemNumber && normalizedProblems.length > 0) {
      context.currentProblemNumber = normalizedProblems[0].problemNumber;
      contextDirty = true;
    }

    if (contextDirty) {
      await db
        .update(incident)
        .set({
          stateContext: JSON.stringify(context),
        })
        .where(eq(incident.id, incidentId));
    }

    // Calculer informations additionnelles
    const poolProgress = calculatePoolProgress(context);
    const currentPrompt = getPoolPrompt(context);

    // Calculer temps restants
    let arrivalTimeRemaining: number | null = null;
    if (context.arrivalDeadline && context.state === 'ASSESSING') {
      const remaining = context.arrivalDeadline.getTime() - Date.now();
      arrivalTimeRemaining = Math.max(0, Math.round(remaining / 1000 / 60));
    }

    let poolTimeRemaining: number | null = null;
    if (context.poolTotalMinutes && isPoolState(context.state)) {
      const elapsedMinutes = calculatePoolElapsed(context);
      poolTimeRemaining = Math.max(0, context.poolTotalMinutes - elapsedMinutes);
    }

    // Helper to ensure date is ISO string
    const toISOString = (date: any) => {
      if (!date) return null;
      if (typeof date === 'string') return date;
      if (date instanceof Date) return date.toISOString();
      return date;
    };

    return NextResponse.json({
      success: true,
      state: context.state,
      context: {
        ...context,
        // Ensure dates are ISO strings for JSON
        arrivalTime: toISOString(context.arrivalTime),
        arrivalDeadline: toISOString(context.arrivalDeadline),
        poolStartTime: toISOString(context.poolStartTime),
        poolPausedTime: toISOString(context.poolPausedTime),
        finalizationStartTime: toISOString(context.finalizationStartTime),
        finalizationDeadline: toISOString(context.finalizationDeadline),
        completedTime: toISOString(context.completedTime),
        travelStopTime: toISOString(context.travelStopTime),
        travelBackStopTime: toISOString(context.travelBackStopTime),
        assessmentStopTime: toISOString(context.assessmentStopTime),
        diagnosticStopTime: toISOString(context.diagnosticStopTime),
        repairStopTime: toISOString(context.repairStopTime),
        finalizationStopTime: toISOString(context.finalizationStopTime),
      },
      poolProgress,
      currentPrompt,
      timeRemaining: {
        arrival: arrivalTimeRemaining,
        pool: poolTimeRemaining,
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
    console.error('Get state error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
