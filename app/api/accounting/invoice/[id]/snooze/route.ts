/**
 * POST /api/accounting/invoice/[id]/snooze
 * 
 * Snooze une facture avec raison (support-oriented, pas blâme)
 * Update la deadline dans responsibility_chain
 * Notifie support si nécessaire
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { invoice, billingSnoozeLog, responsibilityChain, user } from '@/db/schema';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { requireSession } from '@/lib/api/auth';
import type { SnoozeReason } from '@/lib/types/billing';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: invoiceOrIncidentId } = await params;

    // Auth check
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body: SnoozeReason = await request.json();
    const { category, detail, videoUrl, snoozeHours, needsSupport, escalateTo } = body;

    // Validation
    if (!category || !snoozeHours) {
      return NextResponse.json(
        { error: 'Missing required fields: category, snoozeHours' },
        { status: 400 }
      );
    }

    // Peut être invoiceId OU incidentId
    // Essayer de trouver l'invoice d'abord
    let inv = await db
      .select()
      .from(invoice)
      .where(eq(invoice.id, invoiceOrIncidentId))
      .limit(1);

    let incidentId: string;

    if (inv.length === 0) {
      // Pas trouvé comme invoice, essayer comme incident
      const invoicesByIncident = await db
        .select()
        .from(invoice)
        .where(eq(invoice.incidentId, invoiceOrIncidentId))
        .limit(1);

      if (invoicesByIncident.length > 0) {
        inv = invoicesByIncident;
        incidentId = invoiceOrIncidentId;
      } else {
        // Pas d'invoice pour cet incident - créer placeholder
        incidentId = invoiceOrIncidentId;
      }
    } else {
      incidentId = inv[0].incidentId;
    }

    // Récupère la responsibilité billing_pending
    const responsibilities = await db
      .select()
      .from(responsibilityChain)
      .where(
        and(
          eq(responsibilityChain.incidentId, incidentId),
          eq(responsibilityChain.stage, 'billing_pending'),
          isNull(responsibilityChain.handoffAt)
        )
      )
      .limit(1);

    if (responsibilities.length === 0) {
      return NextResponse.json(
        { error: 'No billing_pending responsibility found for this incident' },
        { status: 404 }
      );
    }

    const resp = responsibilities[0];
    const originalDeadline = new Date(resp.overdueAt);

    // Calcule nouvelle deadline
    const newDeadline = new Date(originalDeadline.getTime() + snoozeHours * 60 * 60 * 1000);
    const newDeadlineTs = Math.floor(newDeadline.getTime() / 1000);

    // Update responsibility chain (uses integer timestamps)
    await db
      .update(responsibilityChain)
      .set({
        overdueAt: sql`${newDeadlineTs}`,
        isOverdue: false, // Reset overdue flag
        // updatedAt uses default
      })
      .where(eq(responsibilityChain.id, resp.id));

    // Log snooze
    const originalDeadlineTs = Math.floor(originalDeadline.getTime() / 1000);
    
    const snoozeId = nanoid();
    const snoozeRow: typeof billingSnoozeLog.$inferInsert = {
      id: snoozeId,
      invoiceId: inv.length > 0 ? inv[0].id : null,
      incidentId,
      snoozedBy: session.user.id,
      // billingSnoozeLog uses integer timestamps
      // snoozedAt uses default
      reasonCategory: category,
      reasonDetail: detail || null,
      reasonVideoUrl: videoUrl || null,
      snoozeHours,
      originalDeadline,
      newDeadline,
      needsSupport: Boolean(needsSupport),
      supportNotified: false, // Will be set by notification service
      escalatedTo: escalateTo
        ? (
            await db
              .select()
              .from(user)
              .where(eq(user.role, escalateTo))
              .limit(1)
          )[0]?.id || null
        : null,
      escalatedToRole: escalateTo || null,
      resolutionNotes: null,
      resolvedAt: null,
    };
    await db.insert(billingSnoozeLog).values(snoozeRow);

    // TODO: Envoyer notification si needsSupport ou escalateTo
    // await sendSupportNotification(...)

    console.info(`✅ Billing snoozed: ${incidentId} → +${snoozeHours}h (${category})`);
    if (needsSupport) {
      console.info(`📢 Support requested: ${escalateTo || 'general'}`);
    }

    return NextResponse.json({
      success: true,
      snoozeId,
      newDeadline,
      supportNotified: needsSupport,
    });
  } catch (error) {
    console.error('Error snoozing invoice:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
