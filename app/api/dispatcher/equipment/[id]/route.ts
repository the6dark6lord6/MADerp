import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { branch, client, equipment, equipmentType, incident, incidentEquipment } from '@/db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';

const EQUIPMENT_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

function assertRole(role: string) {
  if (!EQUIPMENT_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

function normalize(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    const { id } = await params;

    const [record] = await db
      .select({
        id: equipment.id,
        clientId: equipment.clientId,
        clientName: client.name,
        unitNumber: equipment.unitNumber,
        vin: equipment.vin,
        type: equipment.type,
        equipmentTypeId: equipment.equipmentTypeId,
        equipmentType: equipmentType.name,
        mobility: equipment.mobility ?? equipmentType.mobility,
        make: equipment.make,
        model: equipment.model,
        year: equipment.year,
        color: equipment.color,
        notes: equipment.notes,
        status: equipment.status,
        branchId: equipment.branchId,
        branchName: branch.name,
        location: equipment.location,
        odometerKm: equipment.odometerKm,
        engineHours: equipment.engineHours,
        updatedAt: equipment.updatedAt,
      })
      .from(equipment)
      .leftJoin(client, eq(client.id, equipment.clientId))
      .leftJoin(equipmentType, eq(equipmentType.id, equipment.equipmentTypeId))
      .leftJoin(branch, eq(branch.id, equipment.branchId))
      .where(eq(equipment.id, id))
      .limit(1);

    if (!record) {
      return NextResponse.json({ error: 'Équipement introuvable' }, { status: 404 });
    }

    const incidents = await db
      .select({
        incidentId: incident.id,
        status: incident.status,
        problemNature: incident.problemNature,
        createdAt: incident.createdAt,
        assignedTechId: incident.assignedTechId,
      })
      .from(incidentEquipment)
      .leftJoin(incident, eq(incident.id, incidentEquipment.incidentId))
      .where(eq(incidentEquipment.equipmentId, id))
      .orderBy(desc(incident.createdAt))
      .limit(50);

    const installedParts = await db
      .select({
        id: sql<string>`id`,
        partName: sql<string>`part_name`,
        quantity: sql<number>`quantity`,
        odometerKm: sql<number | null>`odometer_km`,
        engineHours: sql<number | null>`engine_hours`,
        incidentId: sql<string | null>`incident_id`,
        installedAt: sql<number | string>`installed_at`,
      })
      .from(sql`equipment_part`)
      .where(sql`equipment_id = ${id}`)
      .orderBy(sql`installed_at DESC`)
      .limit(50);

    const consumedParts = await db
      .select({
        id: sql<string>`id`,
        partName: sql<string>`part_name`,
        quantity: sql<number>`quantity`,
        odometerKm: sql<number | null>`odometer_km`,
        engineHours: sql<number | null>`engine_hours`,
        incidentId: sql<string>`incident_id`,
        usedAt: sql<number | string>`used_at`,
      })
      .from(sql`incident_part`)
      .where(sql`equipment_id = ${id}`)
      .orderBy(sql`used_at DESC`)
      .limit(50);

    return NextResponse.json({
      success: true,
      equipment: record,
      incidents,
      installedParts,
      consumedParts,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Get equipment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    const { id } = await params;

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }

    const updates: Partial<typeof equipment.$inferInsert> = {};
    const strFields: Array<keyof typeof updates> = [
      'unitNumber',
      'vin',
      'type',
      'make',
      'model',
      'color',
      'notes',
      'location',
    ];
    strFields.forEach((key) => {
      const raw = (body as any)[key];
      if (typeof raw === 'undefined') return;
      updates[key] = normalize(raw) || null;
    });

    if (typeof (body as any).status === 'string') {
      const status = (body as any).status.toLowerCase();
      if (status === 'active' || status === 'out_of_service') {
        updates.status = status as any;
      }
    }

    if (typeof (body as any).branchId === 'string') {
      const branchId = normalize((body as any).branchId);
      updates.branchId = branchId || null;
    }

    if (typeof (body as any).equipmentTypeId === 'string') {
      const equipmentTypeId = normalize((body as any).equipmentTypeId);
      if (equipmentTypeId) {
        const [typeRow] = await db
          .select({ id: equipmentType.id, mobility: equipmentType.mobility })
          .from(equipmentType)
          .where(eq(equipmentType.id, equipmentTypeId))
          .limit(1);
        if (typeRow) {
          updates.equipmentTypeId = typeRow.id;
          updates.mobility = (typeRow.mobility as any) || 'mobile';
        }
      } else {
        updates.equipmentTypeId = null;
      }
    }

    if (typeof (body as any).mobility === 'string') {
      const mobility = (body as any).mobility.toLowerCase();
      if (mobility === 'mobile' || mobility === 'fixed') {
        updates.mobility = mobility as any;
      }
    }

    const odometerKm =
      typeof (body as any).odometerKm === 'number'
        ? (body as any).odometerKm
        : (body as any).odometerKm
        ? Number((body as any).odometerKm)
        : null;
    if (odometerKm !== null && Number.isFinite(odometerKm)) {
      updates.odometerKm = odometerKm;
    }

    const engineHours =
      typeof (body as any).engineHours === 'number'
        ? (body as any).engineHours
        : (body as any).engineHours
        ? Number((body as any).engineHours)
        : null;
    if (engineHours !== null && Number.isFinite(engineHours)) {
      updates.engineHours = engineHours;
    }

    if (typeof (body as any).year !== 'undefined') {
      const year = Number((body as any).year);
      updates.year = Number.isFinite(year) ? year : null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true, updated: false });
    }

    updates.updatedAt = new Date();

    const result = await db.update(equipment).set(updates).where(eq(equipment.id, id)).returning({ id: equipment.id });
    if (!result.length) {
      return NextResponse.json({ error: 'Équipement introuvable' }, { status: 404 });
    }

    return NextResponse.json({ success: true, updated: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Update equipment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
