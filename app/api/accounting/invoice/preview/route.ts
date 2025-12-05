/**
 * GET /api/accounting/invoice/preview?incidentId=X
 * 
 * Génère un preview des lignes de facturation pour une intervention
 * Utilisé par InvoiceGeneratorModal pour auto-populate
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';
import {
  calculateBillableTime,
  calculateBillableKm,
  generateInvoiceLines,
  applyFaultAdjustments,
  DEFAULT_BILLING_RATES,
} from '@/lib/services/billing-calculator';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    // Auth check
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const incidentId = searchParams.get('incidentId');

    if (!incidentId) {
      return NextResponse.json(
        { error: 'Missing incidentId' },
        { status: 400 }
      );
    }

    // Plus besoin de code mock pour placeholders!
    // Les incidents de test sont maintenant de VRAIS incidents dans la DB
    // avec isTestData = true, donc ils passent par le code réel ci-dessous

    // Fetch incident réel
    const incidents = await db
      .select()
      .from(incident)
      .where(and(
        eq(incident.id, incidentId),
        sql`${incident.deletedAt} IS NULL`
      ))
      .limit(1);

    if (incidents.length === 0) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }

    const inc = incidents[0];

    // Parse stateContext (peut être string ou déjà objet)
    let context;
    if (typeof inc.stateContext === 'string') {
      try {
        context = JSON.parse(inc.stateContext);
      } catch (e) {
        console.error('Failed to parse stateContext:', e);
        return NextResponse.json({ error: 'Invalid state context' }, { status: 400 });
      }
    } else {
      context = inc.stateContext;
    }

    if (!context) {
      return NextResponse.json({ error: 'No state context found' }, { status: 400 });
    }

    // Génère lignes auto
    const lineItems = await generateInvoiceLines(
      incidentId,
      context,
      DEFAULT_BILLING_RATES
    );

    // Ajustements fault
    const adjustments = await applyFaultAdjustments(
      incidentId,
      context,
      DEFAULT_BILLING_RATES
    );

    return NextResponse.json({
      lineItems,
      adjustments,
    });
  } catch (error) {
    console.error('Error generating invoice preview:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
