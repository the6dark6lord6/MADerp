/**
 * GET /api/incident/[id]
 * 
 * Récupère les données d'un incident
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { equipment, incidentEquipment } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;

    const incidentRecord = await assertIncidentAccess(incidentId, session, {
      allowUnassigned: true,
      allowProposalAccess: true,
    });
    const equipmentRows = await db
      .select({
        id: incidentEquipment.equipmentId,
        unitNumber: equipment.unitNumber,
        vin: equipment.vin,
        type: equipment.type,
        make: equipment.make,
        model: equipment.model,
      })
      .from(incidentEquipment)
      .leftJoin(equipment, eq(equipment.id, incidentEquipment.equipmentId))
      .where(eq(incidentEquipment.incidentId, incidentId));
    const equipmentList = equipmentRows
      .filter((row) => row.id)
      .map((row) => ({
        id: row.id as string,
        unitNumber: row.unitNumber ?? null,
        vin: row.vin ?? null,
        type: row.type ?? null,
        make: row.make ?? null,
        model: row.model ?? null,
      }));

    return NextResponse.json({
      success: true,
      incident: {
        id: incidentRecord.id,
        clientName: incidentRecord.clientCompany,
        problemDescription: incidentRecord.problemNature,
        assignedTechId: incidentRecord.assignedTechId,
        locationDescription: incidentRecord.locationAddress,
        lat: incidentRecord.locationLat,
        lng: incidentRecord.locationLng,
        status: incidentRecord.status,
        createdAt: incidentRecord.createdAt,
        clientPhone: incidentRecord.clientPhone,
        onsiteContactName: incidentRecord.onsiteContactName,
        onsiteContactPhone: incidentRecord.onsiteContactPhone,
        responsibleName: incidentRecord.responsibleName,
        responsiblePhone: incidentRecord.responsiblePhone,
        equipment: equipmentList,
        unitNumber: equipmentList[0]?.unitNumber ?? null,
      },
    });
  } catch (error: any) {
    if (error instanceof IncidentNotFoundError) {
      return NextResponse.json(
        { success: false, error: 'Incident not found' },
        { status: 404 }
      );
    }
    if (error instanceof IncidentForbiddenError) {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }
    if (error instanceof UnauthorizedError) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('Error fetching incident:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
