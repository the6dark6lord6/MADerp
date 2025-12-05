import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { equipmentPart, equipment, incident } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

function assertRole(role: string) {
  if (!ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

async function ensureTable() {
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS equipment_part (
      id text PRIMARY KEY NOT NULL,
      equipment_id text NOT NULL,
      incident_id text,
      part_name text NOT NULL,
      quantity integer NOT NULL DEFAULT (1),
      odometer_km real,
      engine_hours real,
      installed_at integer NOT NULL DEFAULT (unixepoch())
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
    await ensureTable();
    const { id } = await params;

    const parts = await db
      .select({
        id: equipmentPart.id,
        equipmentId: equipmentPart.equipmentId,
        incidentId: equipmentPart.incidentId,
        partName: equipmentPart.partName,
        quantity: equipmentPart.quantity,
        odometerKm: equipmentPart.odometerKm,
        engineHours: equipmentPart.engineHours,
        installedAt: equipmentPart.installedAt,
      })
      .from(equipmentPart)
      .where(eq(equipmentPart.equipmentId, id))
      .orderBy(desc(equipmentPart.installedAt));

    return NextResponse.json({ success: true, parts });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('List equipment parts error:', error);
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
    await ensureTable();
    const { id: equipmentId } = await params;

    const [eqRow] = await db.select({ id: equipment.id }).from(equipment).where(eq(equipment.id, equipmentId)).limit(1);
    if (!eqRow) {
      return NextResponse.json({ error: 'Équipement introuvable' }, { status: 404 });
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
    const incidentId = normalizeString((body as any).incidentId);
    if (incidentId) {
      const [incRow] = await db.select({ id: incident.id }).from(incident).where(eq(incident.id, incidentId)).limit(1);
      if (!incRow) {
        return NextResponse.json({ error: 'Incident introuvable' }, { status: 404 });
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
    await db.insert(equipmentPart).values({
      id,
      equipmentId,
      incidentId: incidentId || null,
      partName,
      quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
      odometerKm: Number.isFinite(odometerKm) ? odometerKm : null,
      engineHours: Number.isFinite(engineHours) ? engineHours : null,
      installedAt: new Date(),
    });

    return NextResponse.json({ success: true, partId: id });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Create equipment part error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
