/**
 * GET /api/accounting/intervention/[id]
 * 
 * Détails complets d'une intervention pour facturation:
 * - Incident info
 * - State machine context
 * - Billing data (auto-calculés)
 * - Médias
 * - Fault determination (si présent)
 * - Invoice (si existe)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident, user, mediaAsset, faultDetermination, invoice } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';
import { hydrateInterventionContext } from '@/lib/services/intervention-state-machine';
import {
  calculateBillableTime,
  calculateBillableKm,
  generateInvoiceLines,
  applyFaultAdjustments,
  calculateInvoiceTotal,
} from '@/lib/services/billing-calculator';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;

    // Auth check
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Récupère l'incident
    const incidents = await db
      .select({
        incident,
        tech: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
      })
      .from(incident)
      .leftJoin(user, eq(user.id, incident.assignedTechId))
      .where(and(
        eq(incident.id, incidentId),
        sql`${incident.deletedAt} IS NULL`
      ))
      .limit(1);

    if (incidents.length === 0) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }

    const { incident: inc, tech } = incidents[0];

    // Hydrate context
    const context = inc.stateContext
      ? hydrateInterventionContext(JSON.parse(inc.stateContext as string))
      : null;

    // Calculs billing
    let billing = null;
    if (context) {
      const timeBreakdown = calculateBillableTime(context);
      const kmBreakdown = await calculateBillableKm(incidentId);
      const lineItems = await generateInvoiceLines(incidentId, context);
      const adjustments = await applyFaultAdjustments(incidentId, context);
      const totals = calculateInvoiceTotal(lineItems, adjustments, 0);

      billing = {
        timeBreakdown,
        kmBreakdown,
        lineItems,
        adjustments,
        totals,
      };
    }

    // Récupère médias
    const media = await db
      .select()
      .from(mediaAsset)
      .where(eq(mediaAsset.incidentId, incidentId));

    const mediaByType = {
      photos: media.filter((m) => m.type === 'photo'),
      videos: media.filter((m) => m.type === 'video'),
      audio: media.filter((m) => m.type === 'audio'),
    };

    // Récupère fault determination
    const faults = await db
      .select()
      .from(faultDetermination)
      .where(eq(faultDetermination.incidentId, incidentId));

    const fault = faults.length > 0 ? faults[0] : null;

    // Récupère invoice si existe
    const invoices = await db
      .select()
      .from(invoice)
      .where(eq(invoice.incidentId, incidentId))
      .limit(1);

    const existingInvoice = invoices.length > 0 ? invoices[0] : null;

    return NextResponse.json({
      incident: inc,
      context,
      tech,
      billing,
      media: mediaByType,
      faultDetermination: fault,
      invoice: existingInvoice,
    });
  } catch (error) {
    console.error('Error fetching intervention billing details:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
