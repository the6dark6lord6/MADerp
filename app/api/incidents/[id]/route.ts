/**
 * GET /api/incidents/[id]
 * 
 * Récupère les détails d'un incident spécifique
 * Utilisé par InvoiceInfoModal pour charger les données
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident, incidentEquipment, user, equipment } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    
    // Auth check - accounting, admin, superadmin can view
    const allowedRoles = ['accounting', 'admin', 'superadmin', 'dispatcher', 'tech'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id: incidentId } = await params;

    // Fetch incident avec tech info + équipements liés
    const rows = await db
      .select({
        incident: incident,
        tech: {
          id: user.id,
          name: user.name,
          role: user.role,
        },
        equipmentId: incidentEquipment.equipmentId,
        equipmentUnitNumber: equipment.unitNumber,
        equipmentVin: equipment.vin,
        equipmentType: equipment.type,
        equipmentMake: equipment.make,
        equipmentModel: equipment.model,
      })
      .from(incident)
      .leftJoin(user, eq(user.id, incident.assignedTechId))
      .leftJoin(incidentEquipment, eq(incidentEquipment.incidentId, incident.id))
      .leftJoin(equipment, eq(equipment.id, incidentEquipment.equipmentId))
      .where(and(
        eq(incident.id, incidentId),
        sql`${incident.deletedAt} IS NULL`
      ));

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }

    const inc = rows[0].incident;
    const tech = rows[0].tech;
    const equipmentMap = new Map<string, {
      id: string;
      unitNumber: string | null;
      vin: string | null;
      type: string | null;
      make: string | null;
      model: string | null;
    }>();
    rows.forEach((row) => {
      if (!row.equipmentId) return;
      equipmentMap.set(row.equipmentId, {
        id: row.equipmentId,
        unitNumber: row.equipmentUnitNumber ?? null,
        vin: row.equipmentVin ?? null,
        type: row.equipmentType ?? null,
        make: row.equipmentMake ?? null,
        model: row.equipmentModel ?? null,
      });
    });
    const equipmentList = Array.from(equipmentMap.values());

    // Format response pour InvoiceInfoModal
    return NextResponse.json({
      id: inc.id,
      clientCompany: inc.clientCompany,
      locationAddress: inc.locationAddress,
      problemNature: inc.problemNature,
      completedAt: inc.completedAt,
      
      // Tech info
      assignedTechName: tech?.name || 'Inconnu',
      assignedTechTitle: tech?.role === 'tech' ? 'Technicien' : tech?.role || 'Technicien',
      
      // Unit/Equipment
      unitNumber: equipmentList[0]?.unitNumber || '',
      equipmentId: equipmentList[0]?.id || '',
      equipment: equipmentList,
      
      // Additional techs (si multi-tech dans le futur)
      additionalTechs: [], // TODO: Implémenter multi-tech
    });
  } catch (error) {
    console.error('Error fetching incident:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
