import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incident, incidentEvent } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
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
    const body = await request.json().catch(() => null);
    const reason =
      typeof body?.reason === 'string'
        ? body.reason.trim().slice(0, 500)
        : null;

    const [existing] = await db
      .select()
      .from(incident)
      .where(and(
        eq(incident.id, incidentId),
        sql`${incident.deletedAt} IS NULL`
      ))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Incident introuvable' }, { status: 404 });
    }

    if (existing.status === 'cancelled') {
      return NextResponse.json(
        { error: 'Incident deja annule' },
        { status: 400 },
      );
    }

    const now = new Date();

    await db
      .update(incident)
      .set({
        status: 'cancelled',
        assignedTechId: null,
        updatedAt: now,
      })
      .where(eq(incident.id, incidentId));

    await db.insert(incidentEvent).values({
      id: nanoid(),
      incidentId,
      userId: session.user.id,
      eventType: 'STATUS_CHANGED',
      timestamp: now,
      contentText: 'Incident annule',
      metadata: JSON.stringify({
        from: existing.status,
        to: 'cancelled',
        reason: reason || null,
      }),
    });

    await logIncidentFeedEntry({
      incidentId,
      authorId: session.user.id,
      authorRole: mapAuthorRole(session.user.role),
      entryType: 'system_alert',
      contentText: reason
        ? `Incident annule • ${reason}`
        : 'Incident annule par le dispatch.',
      contentJson: {
        action: 'cancel',
        reason: reason || null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Dispatcher cancel error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

