/**
 * POST /api/tech/incidents
 * 
 * Permet au tech de créer un incident (sollicité sur place)
 * Auto-attribution par défaut
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incident, incidentEvent } from '@/db/schema';
import { nanoid } from 'nanoid';
import { createInitialContext } from '@/lib/services/intervention-state-machine';

const HIGH_DEPOSIT_THRESHOLD_CENTS = 250000;

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    if (session.user.role !== 'tech') {
      return NextResponse.json({ error: 'Forbidden - Tech only' }, { status: 403 });
    }

    const body = await request.json();
    
    // Validation minimale (même que dispatcher)
    if (!body.companyName) {
      return NextResponse.json({ error: 'Nom entreprise requis' }, { status: 400 });
    }
    if (!body.callerName || !body.callerPhone) {
      return NextResponse.json({ error: 'Info appelant requise' }, { status: 400 });
    }
    if (!body.description) {
      return NextResponse.json({ error: 'Description requise' }, { status: 400 });
    }

    const incidentId = nanoid();
    const context = createInitialContext(incidentId);
    const estimatedDeposit =
      typeof body.estimatedDeposit === 'number'
        ? body.estimatedDeposit
        : body.estimatedDeposit
        ? Number(body.estimatedDeposit)
        : null;

    context.depositRequired = body.depositRequired !== false;
    context.depositStatus =
      body.depositStatus === 'received' || body.depositStatus === 'waived' ? body.depositStatus : 'pending';
    context.estimatedDepositCents = Number.isFinite(estimatedDeposit) ? Number(estimatedDeposit) : null;

    const requiresAdminApproval =
      body.requiresAdminApproval === true ||
      ((context.estimatedDepositCents ?? 0) > HIGH_DEPOSIT_THRESHOLD_CENTS && context.depositStatus !== 'received');
    context.requiresAdminApproval = requiresAdminApproval;

    const now = new Date();

    // Déterminer assignation
    const assignToTechId = body.assignToTechId || session.user.id;

    await db.insert(incident).values({
      id: incidentId,
      status: assignToTechId === session.user.id ? 'assigned' : 'created',
      clientCompany: body.companyName,
      clientPhone: body.companyPhone || body.callerPhone,
      clientEmail: body.companyEmail || '',
      problemNature: body.description,
      onsiteContactName: body.onsiteName || body.callerName,
      onsiteContactPhone: body.onsitePhone || body.callerPhone,
      responsibleName: body.responsibleName || body.callerName || body.companyName,
      responsiblePhone: body.responsiblePhone || body.callerPhone || body.companyPhone,
      locationLat: body.locationLat || 48.2426,
      locationLng: body.locationLng || -79.0219,
      locationAddress: body.locationAddress || '',
      branchId: null,
      assignedTechId: assignToTechId,
      nearestServicePointId: body.nearestServicePointId || null,
      interventionTypeId: null,
      stateContext: JSON.stringify(context),
      requiresManualReview: requiresAdminApproval,
      reviewReason: requiresAdminApproval
        ? 'Depot estime > 2500$ sans depot recu : approbation admin requise'
        : null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(incidentEvent).values({
      id: nanoid(),
      incidentId,
      userId: session.user.id,
      eventType: 'INCIDENT_CREATED',
      timestamp: now,
      contentText: `Incident créé par ${session.user.name}`,
    });

    console.log(`✅ Incident créé par tech: ${incidentId} (${session.user.name})`);
    if (assignToTechId === session.user.id) {
      console.log(`   Auto-assigné à lui-même`);
    } else {
      console.log(`   Assigné à tech: ${assignToTechId}`);
    }

    return NextResponse.json({
      success: true,
      incidentId,
      autoAssigned: assignToTechId === session.user.id,
    });
  } catch (error) {
    console.error('Tech create incident error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


