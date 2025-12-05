import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incident, incidentProposal, user } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { logIncidentFeedEntry } from '@/lib/services/incident-feed';
import { nanoid } from 'nanoid';

const DISPATCH_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

function assertDispatcher(role: string) {
  if (!DISPATCH_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

function mapAuthorRole(role: string): 'dispatcher' | 'admin' {
  if (role === 'dispatcher') return 'dispatcher';
  return 'admin';
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertDispatcher(session.user.role);

    const { id: incidentId } = await params;
    const body = await request.json();
    const { techId } = body;

    if (!techId || typeof techId !== 'string') {
      return NextResponse.json(
        { error: 'techId is required' },
        { status: 400 },
      );
    }

    const incidentRows = await db
      .select()
      .from(incident)
      .where(and(
        eq(incident.id, incidentId),
        sql`${incident.deletedAt} IS NULL`
      ))
      .limit(1);

    if (incidentRows.length === 0) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }

    const techRows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
      })
      .from(user)
      .where(eq(user.id, techId))
      .limit(1);

    const tech = techRows[0];
    const isAssignableRole = tech && (tech.role === 'tech' || tech.role === 'superadmin');
    if (!tech || !isAssignableRole) {
      return NextResponse.json(
        { error: 'Tech not found' },
        { status: 404 },
      );
    }
    if (tech.active === false) {
      return NextResponse.json(
        { error: 'Tech is inactive' },
        { status: 400 },
      );
    }

    const existing = incidentRows[0];
    if (existing.status === 'cancelled') {
      return NextResponse.json(
        { error: 'Incident annule' },
        { status: 400 },
      );
    }
    if (existing.status === 'completed') {
      return NextResponse.json(
        { error: 'Incident deja complete' },
        { status: 400 },
      );
    }

    if (existing.assignedTechId) {
      return NextResponse.json(
        { error: 'Incident deja attribue' },
        { status: 400 },
      );
    }

    const now = new Date();

    const [existingProposal] = await db
      .select()
      .from(incidentProposal)
      .where(
        and(
          eq(incidentProposal.incidentId, incidentId),
          eq(incidentProposal.techId, techId),
          eq(incidentProposal.status, 'pending'),
        ),
      )
      .limit(1);

    if (existingProposal) {
      return NextResponse.json(
        { error: 'Une proposition est deja en attente pour ce technicien' },
        { status: 400 },
      );
    }

    await db.insert(incidentProposal).values({
      id: nanoid(),
      incidentId,
      techId,
      status: 'pending',
      createdAt: now,
    });

    await logIncidentFeedEntry({
      incidentId,
      authorId: session.user.id,
      authorRole: mapAuthorRole(session.user.role),
      entryType: 'system_alert',
      contentText: `${tech.name || tech.email} a recu une proposition d'intervention`,
      contentJson: {
        action: 'proposal_created',
        to: techId,
      },
    });

    return NextResponse.json({
      success: true,
      proposalTechId: techId,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Dispatcher reassign error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
