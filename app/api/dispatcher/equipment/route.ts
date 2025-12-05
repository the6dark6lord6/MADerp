/**
 * POST /api/dispatcher/equipment
 * Crée un équipement pour un client (dispatcher/admin/superadmin).
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { branch, client, equipment, equipmentType, incidentEquipment } from '@/db/schema';
import { and, desc, eq, or } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const DISPATCH_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

function assertDispatcher(role: string) {
  if (!DISPATCH_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertDispatcher(session.user.role);

    const searchParams = request.nextUrl.searchParams;
    const clientId = (searchParams.get('clientId') || '').trim();
    const statusFilter = (searchParams.get('status') || '').trim();
    const incidentId = (searchParams.get('incidentId') || '').trim();

    const selectFields: Record<string, any> = {
      id: equipment.id,
      clientId: equipment.clientId,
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
    };

    const includeAttachment = Boolean(incidentId);
    if (includeAttachment) {
      selectFields.attachedIncidentId = incidentEquipment.incidentId;
    }

    let query = db
      .select(selectFields)
      .from(equipment)
      .leftJoin(equipmentType, eq(equipmentType.id, equipment.equipmentTypeId))
      .leftJoin(branch, eq(branch.id, equipment.branchId));

    if (includeAttachment) {
      query = query.leftJoin(
        incidentEquipment,
        and(eq(incidentEquipment.equipmentId, equipment.id), eq(incidentEquipment.incidentId, incidentId)),
      );
    }

    const filtered = clientId ? query.where(eq(equipment.clientId, clientId)) : query;

    const rows = await filtered
      .orderBy(desc(equipment.updatedAt))
      .limit(clientId ? 100 : 200);

    const equipmentList = rows
      .map((row) => ({
        ...row,
        attached: includeAttachment ? Boolean((row as any).attachedIncidentId) : false,
        attachedIncidentId: undefined,
      }))
      .filter((item) => {
        if (!statusFilter) return true;
        return (item.status || '').toLowerCase() === statusFilter.toLowerCase();
      });

    return NextResponse.json({ success: true, equipment: equipmentList });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('List equipment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertDispatcher(session.user.role);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Format JSON invalide' }, { status: 400 });
    }

    const clientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    const incidentId = typeof body.incidentId === 'string' ? body.incidentId.trim() : '';
    if (!clientId) {
      return NextResponse.json({ error: 'clientId requis' }, { status: 400 });
    }

    const [clientRow] = await db.select({ id: client.id }).from(client).where(eq(client.id, clientId)).limit(1);
    if (!clientRow) {
      return NextResponse.json({ error: 'Client introuvable' }, { status: 404 });
    }

    const equipmentTypeId = typeof body.equipmentTypeId === 'string' ? body.equipmentTypeId.trim() : '';
    let resolvedType: { id: string; mobility: 'mobile' | 'fixed' } | null = null;
    if (equipmentTypeId) {
      const [typeRow] = await db
        .select({ id: equipmentType.id, mobility: equipmentType.mobility })
        .from(equipmentType)
        .where(eq(equipmentType.id, equipmentTypeId))
        .limit(1);
      if (typeRow) {
        resolvedType = { id: typeRow.id, mobility: (typeRow.mobility as any) || 'mobile' };
      }
    }

    const status =
      typeof body.status === 'string' && body.status.toLowerCase() === 'out_of_service'
        ? 'out_of_service'
        : 'active';
    const mobility =
      typeof body.mobility === 'string' && body.mobility.toLowerCase() === 'fixed'
        ? 'fixed'
        : resolvedType?.mobility || 'mobile';
    const branchId = typeof body.branchId === 'string' ? body.branchId.trim() : null;
    const location = typeof body.location === 'string' ? body.location.trim() : null;

    const odometerKm =
      typeof body.odometerKm === 'number' ? body.odometerKm : body.odometerKm ? Number(body.odometerKm) : null;
    const engineHours =
      typeof body.engineHours === 'number' ? body.engineHours : body.engineHours ? Number(body.engineHours) : null;

    const unitNumber = typeof body.unitNumber === 'string' ? body.unitNumber.trim() : null;
    const vinValue = typeof body.vin === 'string' ? body.vin.trim() : null;
    const typeValue = typeof body.type === 'string' ? body.type.trim() : null;
    const makeValue = typeof body.make === 'string' ? body.make.trim() : null;
    const modelValue = typeof body.model === 'string' ? body.model.trim() : null;
    const colorValue = typeof body.color === 'string' ? body.color.trim() : null;
    const notesValue = typeof body.notes === 'string' ? body.notes.trim() : null;

    // Idempotence: si un équipement existe déjà pour ce client avec même VIN
    // ou même unitNumber + type, on le réutilise au lieu de créer un doublon.
    let existingEquipmentId: string | null = null;
    if (vinValue || unitNumber) {
      const candidates = await db
        .select({ id: equipment.id, vin: equipment.vin, unitNumber: equipment.unitNumber })
        .from(equipment)
        .where(
          and(
            eq(equipment.clientId, clientId),
            or(
              vinValue ? eq(equipment.vin, vinValue) : undefined,
              unitNumber && typeValue
                ? and(eq(equipment.unitNumber, unitNumber), eq(equipment.type, typeValue))
                : unitNumber
                ? eq(equipment.unitNumber, unitNumber)
                : undefined,
            ),
          ),
        )
        .limit(1);
      if (candidates.length > 0) {
        existingEquipmentId = candidates[0].id;
      }
    }

    const equipmentId = existingEquipmentId || nanoid();

    if (!existingEquipmentId) {
      await db.insert(equipment).values({
        id: equipmentId,
        clientId,
        equipmentTypeId: resolvedType?.id || null,
        mobility,
        unitNumber,
        vin: vinValue,
        type: typeValue,
        make: makeValue,
        model: modelValue,
        year: body.year && Number.isFinite(Number(body.year)) ? Number(body.year) : null,
        color: colorValue,
        notes: notesValue,
        status,
        branchId: branchId || null,
        location: location || null,
        odometerKm: odometerKm && Number.isFinite(odometerKm) ? odometerKm : null,
        engineHours: engineHours && Number.isFinite(engineHours) ? engineHours : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    if (incidentId) {
      await db.insert(incidentEquipment).values({
        id: nanoid(),
        incidentId,
        equipmentId,
        role: typeof body.role === 'string' ? body.role.trim() : null,
        notes: typeof body.notes === 'string' ? body.notes.trim() : null,
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ success: true, equipmentId, reused: Boolean(existingEquipmentId) });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Create equipment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
