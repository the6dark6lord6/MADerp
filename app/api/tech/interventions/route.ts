/**
 * GET /api/tech/interventions
 * 
 * Récupère les interventions du tech avec filtrage actives/archivées
 * 
 * Query params:
 * - status: 'active' | 'archived' | 'all' (default: 'active')
 * - limit: number (default: 50)
 * 
 * ACTIVE = incidents en cours (assigned, in_progress)
 * ARCHIVED = incidents complétés (completed, transférés à comptabilité)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident, responsibilityChain } from '@/db/schema';
import { eq, and, or, desc, inArray, isNull, sql } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    // Seuls les techs peuvent accéder à cette API
    if (session.user.role !== 'tech') {
      return NextResponse.json({ error: 'Forbidden - Tech only' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status') || 'active';
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    const techId = session.user.id;

    // Récupérer les incidents assignés au tech
    const baseConditions = [
      eq(incident.assignedTechId, techId),
      sql`${incident.deletedAt} IS NULL`,
    ];

    if (statusFilter === 'active') {
      // Interventions actives = assigned ou in_progress
      baseConditions.push(inArray(incident.status, ['assigned', 'in_progress']));
    } else if (statusFilter === 'archived') {
      // Interventions archivées = completed
      baseConditions.push(eq(incident.status, 'completed'));
    }

    let query = db
      .select({
        incident: incident,
        responsibility: responsibilityChain,
      })
      .from(incident)
      .leftJoin(
        responsibilityChain,
        and(
          eq(responsibilityChain.incidentId, incident.id),
          isNull(responsibilityChain.handoffAt) // Responsabilité actuelle
        )
      )
      .where(and(...baseConditions));

    // Order by date (les plus récents en premier)
    const results = await query
      .orderBy(desc(incident.createdAt))
      .limit(limit);

    // Formatter les résultats
    const interventions = results.map(({ incident: inc, responsibility: resp }) => {
      const isActive = inc.status === 'assigned' || inc.status === 'in_progress';
      const isArchived = inc.status === 'completed';
      
      // Si complété et transféré à comptabilité
      const transferredToBilling = isArchived && resp?.stage === 'billing_pending';

      return {
        id: inc.id,
        status: inc.status,
        isActive,
        isArchived,
        transferredToBilling,
        
        // Client info
        clientCompany: inc.clientCompany,
        problemNature: inc.problemNature,
        locationAddress: inc.locationAddress,
        
        // Timing
        createdAt: inc.createdAt,
        completedAt: inc.completedAt,
        
        // Hot Potato status
        responsibilityStage: resp?.stage || null,
        responsibilityHolder: resp?.currentHolder || null,
        
        // State context (pour UI)
        stateContext: inc.stateContext,
      };
    });

    const activeCount = interventions.filter(i => i.isActive).length;
    const archivedCount = interventions.filter(i => i.isArchived).length;

    return NextResponse.json({
      success: true,
      interventions,
      meta: {
        techId,
        statusFilter,
        total: interventions.length,
        activeCount,
        archivedCount,
      },
    });

  } catch (error) {
    console.error('Error fetching tech interventions:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
