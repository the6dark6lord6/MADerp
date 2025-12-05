import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { equipment, incident, incidentEquipment } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const DISPATCH_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

function assertDispatcher(role: string) {
  if (!DISPATCH_ROLES.has(role)) {
    throw new Error('forbidden');
  }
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
    const equipmentId =
      typeof body?.equipmentId === 'string' ? body.equipmentId.trim() : '';
    const role = typeof body?.role === 'string' ? body.role.trim() : null;
    const notes = typeof body?.notes === 'string' ? body.notes.trim() : null;

    if (!equipmentId) {
      return NextResponse.json({ error: 'equipmentId requis' }, { status: 400 });
    }

    const [incidentRow] = await db
      .select({ id: incident.id, clientId: sql<string | null>`NULL` })
      .from(incident)
      .where(eq(incident.id, incidentId))
      .limit(1);

    if (!incidentRow) {
      return NextResponse.json({ error: 'Incident introuvable' }, { status: 404 });
    }

    const [equipmentRow] = await db
      .select({ id: equipment.id, clientId: equipment.clientId })
      .from(equipment)
      .where(eq(equipment.id, equipmentId))
      .limit(1);

    if (!equipmentRow) {
      return NextResponse.json({ error: 'Equipement introuvable' }, { status: 404 });
    }

    const [existingLink] = await db
      .select({ id: incidentEquipment.id })
      .from(incidentEquipment)
      .where(
        and(
          eq(incidentEquipment.incidentId, incidentId),
          eq(incidentEquipment.equipmentId, equipmentId),
        ),
      )
      .limit(1);

    if (existingLink) {
      return NextResponse.json({ success: true, alreadyLinked: true });
    }

    await db.insert(incidentEquipment).values({
      id: nanoid(),
      incidentId,
      equipmentId,
      role,
      notes,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true, equipmentId });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Attach equipment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
