/**
 * POST /api/accounting/invoice/[id]/push-to-quickbooks
 * 
 * Push une facture vers QuickBooks
 * QuickBooks enverra l'email au client automatiquement
 * 
 * Phase 3: Implémentation complète OAuth + API QB
 * MVP: Placeholder qui simule le push
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { invoice, quickbooksMapping, responsibilityChain } from '@/db/schema';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { requireSession } from '@/lib/api/auth';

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

    // Vérifier que facture est 'generated'
    if (inv.status !== 'generated' && inv.status !== 'draft') {
      return NextResponse.json(
        { error: 'Invoice must be in draft or generated status to push' },
        { status: 400 }
      );
    }

    // TODO Phase 3: Vraie intégration QuickBooks
    // const qbInvoice = await pushToQuickBooks(inv);
    
    // MVP: Simuler le push
    const mockQBInvoiceId = `QB-${nanoid(10)}`;
    const mockSyncToken = nanoid(8);

    // Créer mapping MAD ↔ QB
    await db.insert(quickbooksMapping).values({
      id: nanoid(),
      madEntityType: 'invoice',
      madEntityId: invoiceId,
      qbEntityId: mockQBInvoiceId,
      qbSyncToken: mockSyncToken,
      syncStatus: 'synced', // MVP: Mock sync
      // lastSyncedAt, createdAt, updatedAt utilisent defaults
    });

    // Update invoice (uses integer timestamps)
    const now = Math.floor(Date.now() / 1000);
    await db
      .update(invoice)
      .set({
        status: 'sent', // QuickBooks a envoyé l'email
        quickbooksId: mockQBInvoiceId,
        quickbooksSyncedAt: sql`${now}`,
        sentBy: session.user.id,
        // updatedAt uses default
      })
      .where(eq(invoice.id, invoiceId));

    // Transfer responsibility de billing_pending → client_payment_pending
    const activeResp = await db
      .select()
      .from(responsibilityChain)
      .where(
        and(
          eq(responsibilityChain.incidentId, inv.incidentId),
          eq(responsibilityChain.stage, 'billing_pending'),
          isNull(responsibilityChain.handoffAt)
        )
      )
      .limit(1);

    if (activeResp.length > 0) {
      const nowTs = Math.floor(Date.now() / 1000);
      const paymentDeadlineTs = Math.floor((Date.now() + 30 * 24 * 60 * 60 * 1000) / 1000); // +30 jours

      // Handoff current responsibility
      await db
        .update(responsibilityChain)
        .set({
          handoffAt: sql`${nowTs}`,
          // updatedAt uses default
        })
        .where(eq(responsibilityChain.id, activeResp[0].id));

      // Create new responsibility for client payment
      await db.insert(responsibilityChain).values({
        id: nanoid(),
        incidentId: inv.incidentId,
        currentHolder: session.user.id, // Client n'est pas user, donc accounting reste holder pour tracking
        currentHolderRole: 'accounting',
        stage: 'client_payment_pending',
        receivedAt: sql`${nowTs}`,
        expectedHandoffMinutes: 30 * 24 * 60, // 30 jours
        overdueAt: sql`${paymentDeadlineTs}`,
        isOverdue: false,
        previousHolder: activeResp[0].currentHolder,
        // updatedAt, createdAt use defaults
      });

      console.info(`✅ Invoice pushed to QuickBooks (mock): ${mockQBInvoiceId}`);
      console.info(`📤 Responsibility transferred: billing_pending → client_payment_pending`);
    }

    return NextResponse.json({
      success: true,
      quickbooksId: mockQBInvoiceId,
      status: 'sent',
      newStage: 'client_payment_pending',
      paymentDeadline: new Date(activeResp[0].overdueAt).getTime() + 30 * 24 * 60 * 60 * 1000,
      note: 'MVP: QuickBooks push simulé - Phase 3 aura vraie intégration OAuth',
    });
  } catch (error) {
    console.error('Error pushing to QuickBooks:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
