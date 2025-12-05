/**
 * POST /api/intervention/[id]/transition
 * 
 * Exécute une transition state machine
 * - Valide la transition
 * - Met à jour le contexte
 * - Sauvegarde dans incident
 * - Crée incident_event
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident, incidentEvent, punchClockEvent } from '@/db/schema';
import { nanoid } from 'nanoid';
import { eq } from 'drizzle-orm';
import {
  executeTransition,
  createInitialContext,
  hydrateInterventionContext,
  normalizeProblems,
  type StateTransition,
  type InterventionContext,
} from '@/lib/services/intervention-state-machine';
import { mapStateToStatus } from '@/lib/utils/phase-helpers';
import { transferResponsibility, transferToBilling } from '@/lib/services/responsibility-service';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';
import { getTimingConfigForIncident } from '@/lib/services/intervention-config';
import { logIncidentFeedEntry } from '@/lib/services/incident-feed';

type IncidentEventType = typeof incidentEvent.$inferInsert['eventType'];
type PunchType = typeof punchClockEvent.$inferInsert['punchType'];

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

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const devBypassHeader = request.headers.get('x-dev-mode') === 'true';
    const { id: incidentId } = await params;
    const body = await request.json();
    const { transition, payload, userId } = body;

    // Validation
    if (!transition) {
      return NextResponse.json(
        { error: 'Missing required field: transition' },
        { status: 400 }
      );
    }

    const existingIncident = await assertIncidentAccess(incidentId, session);

    // Récupérer ou créer le contexte state machine
    const incidentProblems = parseIncidentProblems(existingIncident.problems);
    let context: InterventionContext;
    
    if (existingIncident.stateContext) {
      context = hydrateInterventionContext(
        JSON.parse(existingIncident.stateContext as string)
      );
    } else {
      context = createInitialContext(incidentId, incidentProblems);
    }

    if (!context.problems || context.problems.length === 0) {
      context.problems = incidentProblems;
    }
    context.problems = normalizeProblems(
      context.problems,
      context.problemDescription || existingIncident.problemNature
    );
    if (!context.currentProblemNumber && context.problems.length > 0) {
      context.currentProblemNumber = context.problems[0].problemNumber;
    }

    if (userId && userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const canActForOthers = session.user.role === 'superadmin' || devBypassHeader;
    if (userId && userId !== session.user.id && !canActForOthers) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 },
      );
    }

    const actingUserId = userId && canActForOthers ? userId : session.user.id;
    const authorRole =
      session.user.role === 'superadmin'
        ? 'admin'
        : (session.user.role as 'tech' | 'dispatcher' | 'admin' | 'client');

    // Exécuter la transition
    let transitionPayload = payload || {};

    if (transition === 'START_POOL') {
      const timingConfig = await getTimingConfigForIncident(existingIncident);
      transitionPayload = {
        ...timingConfig,
        ...transitionPayload,
        poolTotalMinutes: transitionPayload.poolTotalMinutes ?? timingConfig.poolTotalMinutes,
        diagnosticMinutes: transitionPayload.diagnosticMinutes ?? timingConfig.diagnosticMinutes,
        toleranceMinutes:
          transitionPayload.toleranceMinutes ?? timingConfig.diagnosticToleranceMinutes,
      };
    }
    if (canActForOthers) {
      transitionPayload.bypassGuards = transitionPayload.bypassGuards ?? true;
    }

    if (
      transition === 'COMPLETE_REPAIR' &&
      transitionPayload.problemResolved &&
      !transitionPayload.finalizationMinutes
    ) {
      const timingConfig = await getTimingConfigForIncident(existingIncident);
      transitionPayload = {
        ...transitionPayload,
        finalizationMinutes: timingConfig.finalizationMinutes,
      };
    }

    // Auto-start pool if a diagnostic completion arrives while not yet in DIAGNOSING
    if (transition === 'COMPLETE_DIAGNOSTIC' && context.state !== 'DIAGNOSING') {
      const timingConfig = await getTimingConfigForIncident(existingIncident);
      const startPoolPayload = {
        poolTotalMinutes: transitionPayload.poolTotalMinutes ?? timingConfig.poolTotalMinutes,
        diagnosticMinutes: transitionPayload.diagnosticMinutes ?? timingConfig.diagnosticMinutes,
        toleranceMinutes: transitionPayload.toleranceMinutes ?? timingConfig.diagnosticToleranceMinutes,
      };

      const startPoolResult = executeTransition(context, 'START_POOL', startPoolPayload);
      if (!startPoolResult.success) {
        return NextResponse.json(
          {
            error: 'START_POOL failed before COMPLETE_DIAGNOSTIC',
            errors: startPoolResult.errors,
            currentState: context.state,
          },
          { status: 400 },
        );
      }
      context = startPoolResult.newContext;
    }

    const previousState = context.state;
    const result = executeTransition(context, transition as StateTransition, transitionPayload);

    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Transition failed',
          errors: result.errors,
          currentState: context.state,
        },
        { status: 400 }
      );
    }

    // Mettre à jour l'incident avec le nouveau contexte
    await db
      .update(incident)
      .set({
        status: mapStateToStatus(result.newState),
        stateContext: JSON.stringify(result.newContext),
      })
      .where(eq(incident.id, incidentId));

    // Créer incident event pour audit trail
    const eventType = mapTransitionToEventType(transition);
    if (eventType) {
      await db.insert(incidentEvent).values({
        id: nanoid(),
        incidentId,
        userId: actingUserId,
        eventType,
        timestamp: new Date(),
        metadata: JSON.stringify({
          transition,
          fromState: context.state,
          toState: result.newState,
          payload: transitionPayload,
        }),
      });
    }

    // Créer punch clock event si applicable
    const punchType = mapTransitionToPunchType(transition);
    if (punchType) {
      await db.insert(punchClockEvent).values({
        id: nanoid(),
        incidentId,
        techId: existingIncident.assignedTechId!,
        punchType,
        startTime: new Date(),
        metadata: JSON.stringify({
          state: result.newState,
          poolUsedMinutes: result.newContext.poolUsedMinutes,
        }),
        optimistic: false,
      });
    }

    // Si intervention complétée, transférer à la facturation
    if (transition === 'ARRIVE_AT_BASE' && result.newState === 'COMPLETED') {
      console.info('🏁 Intervention terminée: Tech arrive à la base');
      console.info(`📦 Incident ${incidentId} ready for billing`);
      
      let transferSucceeded = false;
      try {
        const transferResult = await transferToBilling(
          incidentId, 
          existingIncident.assignedTechId || actingUserId
        );
        
        if (transferResult.success) {
          transferSucceeded = true;
          console.info(`✅ Hot Potato transferred successfully`);
          console.info(`   From: Tech (${existingIncident.assignedTechId})`);
          console.info(`   To: Accounting (${transferResult.accountingUserName})`);
          console.info(`   Stage: billing_pending (SLA: 24h)`);
          
          // Log dans le feed pour traçabilité
          await logIncidentFeedEntry({
            incidentId,
            authorId: actingUserId,
            authorRole: 'system',
            entryType: 'system_alert',
            contentText: `🔄 Intervention transférée à la comptabilité (${transferResult.accountingUserName}) - SLA: 24h`,
            contentJson: {
              action: 'billing_transfer',
              fromUserId: existingIncident.assignedTechId,
              toUserId: transferResult.accountingUserId,
              stage: 'billing_pending',
              slaHours: 24,
            },
          });
        } else {
          console.warn(`⚠️ Billing transfer failed: ${transferResult.error}`);
        }
      } catch (error) {
        console.error('❌ Error transferring to billing:', error);
        // Ne pas bloquer la transition si le transfert échoue
        // La facturation pourra être déclenchée manuellement
      }

      if (!transferSucceeded) {
        try {
          const fallbackUserId = existingIncident.assignedTechId || actingUserId;
          await transferResponsibility({
            incidentId,
            fromUserId: fallbackUserId,
            toUserId: fallbackUserId,
            toRole: 'accounting',
            stage: 'billing_pending',
            expectedHandoffMinutes: 1440, // 24h SLA
          });

          await logIncidentFeedEntry({
            incidentId,
            authorId: actingUserId,
            authorRole: 'system',
            entryType: 'system_alert',
            contentText: 'Transfert compta en attente - assigné temporairement au tech',
            contentJson: {
              action: 'billing_transfer_fallback',
              holderUserId: fallbackUserId,
              stage: 'billing_pending',
            },
          });
        } catch (fallbackError) {
          console.error('Billing fallback failed:', fallbackError);
        }
      }

      // Marquer l'incident comme complété avec timestamp
      await db
        .update(incident)
        .set({
          completedAt: new Date(),
        })
        .where(eq(incident.id, incidentId));
      
      console.info(`📝 Incident marked as completed at ${new Date().toISOString()}`);
    }

    await logIncidentFeedEntry({
      incidentId,
      authorId: actingUserId,
      authorRole,
      entryType: 'state_change',
      contentText: `Transition ${transition} (${previousState} → ${result.newState})`,
      contentJson: {
        transition,
        fromState: previousState,
        toState: result.newState,
        payload: transitionPayload,
      },
    });

    return NextResponse.json({
      success: true,
      state: result.newState,
      context: result.newContext,
      warnings: result.warnings,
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
    console.error('State transition error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper moved to phase-helpers.ts and imported

// Helper: Map transition to event type
function mapTransitionToEventType(transition: string): IncidentEventType | null {
  const mapping: Record<string, IncidentEventType> = {
    'ACCEPT': 'STATUS_CHANGED',
    'REFUSE': 'STATUS_CHANGED',
    'START_TRAVEL_TO_SITE': 'PUNCH_IN',
    'ARRIVE_AT_SITE': 'PUNCH_IN',
    'COMPLETE_ASSESSMENT': 'DELIVERABLE_SUBMITTED',
    'START_POOL': 'STATUS_CHANGED',
    'SWITCH_MODE': 'STATUS_CHANGED',
    'PAUSE_POOL': 'STATUS_CHANGED',
    'RESUME_POOL': 'STATUS_CHANGED',
    'COMPLETE_DIAGNOSTIC': 'DELIVERABLE_SUBMITTED',
    'COMPLETE_REPAIR': 'DELIVERABLE_SUBMITTED',
    'COMPLETE_FINALIZATION': 'DELIVERABLE_SUBMITTED',
    'SOLUTION_FOUND': 'STATUS_CHANGED',
    'START_TRAVEL_TO_BASE': 'PUNCH_OUT',
    'ARRIVE_AT_BASE': 'STATUS_CHANGED',
    'REQUEST_EXTENSION': 'APPROVAL_REQUESTED',
  };
  return mapping[transition] || null;
}

// Helper: Map transition to punch type
function mapTransitionToPunchType(transition: string): PunchType | null {
  const mapping: Record<string, PunchType> = {
    'START_TRAVEL_TO_SITE': 'DEPLACEMENT_VERS_INTERVENTION',
    'ARRIVE_AT_SITE': 'ARRIVEE_INTERVENTION',
    'START_TRAVEL_TO_BASE': 'DEPLACEMENT_VERS_INTERVENTION', // Retour
  };
  return mapping[transition] || null;
}
