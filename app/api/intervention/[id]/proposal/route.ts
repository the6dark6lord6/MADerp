import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incident, incidentEvent, incidentProposal } from '@/db/schema';
import { and, eq, ne, sql } from 'drizzle-orm';
import { IncidentNotFoundError } from '@/lib/api/incident-access';
import {
  createInitialContext,
  hydrateInterventionContext,
  executeTransition,
  type InterventionContext,
} from '@/lib/services/intervention-state-machine';
import { mapStateToStatus } from '@/lib/utils/phase-helpers';
import { logIncidentFeedEntry } from '@/lib/services/incident-feed';
import { nanoid } from 'nanoid';

function forbidden(message = 'Forbidden') {
  return NextResponse.json({ error: message }, { status: 403 });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;

    const [existingIncident] = await db
      .select()
      .from(incident)
      .where(and(
        eq(incident.id, incidentId),
        sql`${incident.deletedAt} IS NULL`
      ))
      .limit(1);

    if (!existingIncident) {
      throw new IncidentNotFoundError();
    }

    if (
      existingIncident.assignedTechId &&
      existingIncident.assignedTechId !== session.user.id
    ) {
      return forbidden('Incident already assigned to another tech');
    }

    const [proposal] = await db
      .select()
      .from(incidentProposal)
      .where(
        and(
          eq(incidentProposal.incidentId, incidentId),
          eq(incidentProposal.techId, session.user.id),
          eq(incidentProposal.status, 'pending'),
        ),
      )
      .limit(1);

    if (!proposal && existingIncident.assignedTechId !== session.user.id) {
      return NextResponse.json(
        { error: 'No pending proposal found for this incident' },
        { status: 404 },
      );
    }

    const now = new Date();
    const baseContext: InterventionContext = existingIncident.stateContext
      ? hydrateInterventionContext(JSON.parse(existingIncident.stateContext as string))
      : createInitialContext(incidentId);

    await db.transaction(async (tx) => {
      await tx
        .update(incident)
        .set({
          assignedTechId: session.user.id,
          updatedAt: now,
        })
        .where(eq(incident.id, incidentId));

      if (proposal) {
        await tx
          .update(incidentProposal)
          .set({
            status: 'accepted',
            respondedAt: now,
          })
          .where(eq(incidentProposal.id, proposal.id));

        await tx
          .update(incidentProposal)
          .set({
            status: 'revoked',
            respondedAt: now,
          })
          .where(
            and(
              eq(incidentProposal.incidentId, incidentId),
              eq(incidentProposal.status, 'pending'),
              ne(incidentProposal.techId, session.user.id),
            ),
          );
      }

      await tx.insert(incidentEvent).values({
        id: nanoid(),
        incidentId,
        userId: session.user.id,
        eventType: 'TECH_ASSIGNED',
        timestamp: now,
        contentText: `${session.user.name || session.user.email} a accepté la proposition`,
        metadata: JSON.stringify({
          action: 'proposal_accepted',
        }),
      });
    });

    const result = executeTransition(baseContext, 'ACCEPT');
    if (!result.success) {
      return NextResponse.json(
        { error: result.errors?.join(', ') || 'Transition failed' },
        { status: 400 },
      );
    }

    await db
      .update(incident)
      .set({
        status: mapStateToStatus(result.newState),
        stateContext: JSON.stringify(result.newContext),
      })
      .where(eq(incident.id, incidentId));

    await logIncidentFeedEntry({
      incidentId,
      authorId: session.user.id,
      authorRole: 'tech',
      entryType: 'state_change',
      contentText: `Transition ACCEPT (PENDING_ACCEPTANCE → ${result.newState})`,
      contentJson: {
        transition: 'ACCEPT',
        fromState: 'PENDING_ACCEPTANCE',
        toState: result.newState,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof IncidentNotFoundError) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Proposal accept error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;

    const [proposal] = await db
      .select()
      .from(incidentProposal)
      .where(
        and(
          eq(incidentProposal.incidentId, incidentId),
          eq(incidentProposal.techId, session.user.id),
          eq(incidentProposal.status, 'pending'),
        ),
      )
      .limit(1);

    if (!proposal) {
      return NextResponse.json(
        { error: 'No pending proposal found to decline' },
        { status: 404 },
      );
    }

    const now = new Date();

    await db.transaction(async (tx) => {
      await tx
        .update(incidentProposal)
        .set({
          status: 'declined',
          respondedAt: now,
        })
        .where(eq(incidentProposal.id, proposal.id));

      await tx.insert(incidentEvent).values({
        id: nanoid(),
        incidentId,
        userId: session.user.id,
        eventType: 'STATUS_CHANGED',
        timestamp: now,
        contentText: `${session.user.name || session.user.email} a refusé la proposition`,
        metadata: JSON.stringify({
          action: 'proposal_declined',
        }),
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Proposal decline error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
