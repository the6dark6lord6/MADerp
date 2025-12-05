/**
 * POST /api/accounting/invoice/[id]/mark-paid
 * 
 * Enregistre un paiement
 * Transfert responsibility à 'completed' (fin du cycle Hot Potato)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { invoice, responsibilityChain } from '@/db/schema';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';

interface MarkPaidBody {
  paidAt?: Date;
  paymentMethod: 'wire' | 'check' | 'card' | 'cash' | 'other';
  paymentReference?: string;
  notes?: string;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id: invoiceId } = await params;

    // Auth check
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body: MarkPaidBody = await request.json();
    const { paidAt, paymentMethod, paymentReference, notes } = body;

    // Validation
    if (!paymentMethod) {
      return NextResponse.json(
        { error: 'Missing required field: paymentMethod' },
        { status: 400 }
      );
    }

    // Récupère la facture
    const invoices = await db
      .select()
      .from(invoice)
      .where(eq(invoice.id, invoiceId))
      .limit(1);

    if (invoices.length === 0) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const inv = invoices[0];
    const paymentDate = paidAt ? new Date(paidAt) : new Date();

    // Update invoice (uses integer timestamps)
    const paidAtTs = Math.floor(paymentDate.getTime() / 1000);
    await db
      .update(invoice)
      .set({
        status: 'paid',
        paidAt: sql`${paidAtTs}`, // Use sql template to insert raw value
        paymentMethod,
        paymentReference: paymentReference || null,
        notes: notes || inv.notes,
        // updatedAt uses default (auto-updated)
      })
      .where(eq(invoice.id, invoiceId));

    // Transfer responsibility à 'completed' (fin du cycle)
    // Trouve la responsibilité client_payment_pending ou billing_pending active
    const activeResp = await db
      .select()
      .from(responsibilityChain)
      .where(
        and(
          eq(responsibilityChain.incidentId, inv.incidentId),
          isNull(responsibilityChain.handoffAt)
        )
      )
      .limit(1);

    if (activeResp.length > 0) {
      const now = Math.floor(Date.now() / 1000);
      await db
        .update(responsibilityChain)
        .set({
          handoffAt: sql`${now}`,
          handoffToUserId: null, // Completed, pas de next holder
          // updatedAt uses default
        })
        .where(eq(responsibilityChain.id, activeResp[0].id));

      console.info(`✅ Payment recorded - Hot potato cycle completed for ${inv.incidentId}`);
    }

    return NextResponse.json({
      success: true,
      invoice: {
        ...inv,
        status: 'paid',
        paidAt: paymentDate,
        paymentMethod,
      },
    });
  } catch (error) {
    console.error('Error marking invoice as paid:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
