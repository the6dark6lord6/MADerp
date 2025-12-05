import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incident, incidentPart, equipment } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

function assertRole(role: string) {
  if (!ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

async function ensurePartTable() {
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS incident_part (
      id text PRIMARY KEY NOT NULL,
      incident_id text NOT NULL,
      equipment_id text,
      part_name text NOT NULL,
      quantity integer NOT NULL DEFAULT (1),
      odometer_km real,
      engine_hours real,
      used_at integer NOT NULL DEFAULT (unixepoch())
    );
  `);
}

function normalizeString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    await ensurePartTable();

    const { id } = await params;

    const parts = await db
      .select({
        id: incidentPart.id,
        incidentId: incidentPart.incidentId,
        equipmentId: incidentPart.equipmentId,
        partName: incidentPart.partName,
        quantity: incidentPart.quantity,
        odometerKm: incidentPart.odometerKm,
        engineHours: incidentPart.engineHours,
        usedAt: incidentPart.usedAt,
      })
      .from(incidentPart)
      .where(eq(incidentPart.incidentId, id))
      .orderBy(desc(incidentPart.usedAt));

    return NextResponse.json({ success: true, parts });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('List incident parts error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    await ensurePartTable();

    const { id: incidentId } = await params;
    const [existing] = await db.select({ id: incident.id }).from(incident).where(eq(incident.id, incidentId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: 'Incident introuvable' }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }

    const partName = normalizeString((body as any).partName);
    if (!partName) {
      return NextResponse.json({ error: 'partName requis' }, { status: 422 });
    }
    const quantity =
      typeof (body as any).quantity === 'number'
        ? (body as any).quantity
        : (body as any).quantity
        ? Number((body as any).quantity)
        : 1;
    const equipmentId = normalizeString((body as any).equipmentId);
    if (equipmentId) {
      const [eqRow] = await db.select({ id: equipment.id }).from(equipment).where(eq(equipment.id, equipmentId)).limit(1);
      if (!eqRow) {
        return NextResponse.json({ error: 'Équipement introuvable' }, { status: 404 });
      }
    }

    const odometerKm =
      typeof (body as any).odometerKm === 'number'
        ? (body as any).odometerKm
        : (body as any).odometerKm
        ? Number((body as any).odometerKm)
        : null;
    const engineHours =
      typeof (body as any).engineHours === 'number'
        ? (body as any).engineHours
        : (body as any).engineHours
        ? Number((body as any).engineHours)
        : null;

    const id = nanoid();
    await db.insert(incidentPart).values({
      id,
      incidentId,
      equipmentId: equipmentId || null,
      partName,
      quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
      odometerKm: Number.isFinite(odometerKm) ? odometerKm : null,
      engineHours: Number.isFinite(engineHours) ? engineHours : null,
      usedAt: new Date(),
    });

    return NextResponse.json({ success: true, partId: id });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Create incident part error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
