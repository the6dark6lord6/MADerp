/**
 * POST /api/accounting/invoice/finalize
 * 
 * Génération complète de facture avec toutes les automatisations:
 * 1. Créer invoice en DB
 * 2. Push QuickBooks (MOCK pour test)
 * 3. Générer PDF (MOCK pour test)
 * 4. Email client (MOCK pour test)
 * 5. Transférer Hot Potato → Recevables
 * 6. Scheduler rappels selon termes (MOCK pour test)
 * 
 * Phase de test: Toutes les intégrations sont mockées (logs seulement)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { invoice, incident, responsibilityChain } from '@/db/schema';
import { eq, sql, and, isNull } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';
import { nanoid } from 'nanoid';

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    // Auth check
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      incidentId,
      invoiceInfo,
      lineItems,
      notes,
      termsNet,
      discountPercent,
    } = body;

    console.info('\n🚀 ========== FINALIZING INVOICE ==========');
    console.info(`📋 Incident: ${incidentId}`);
    console.info(`👤 Client: ${invoiceInfo.clientCompany}`);
    console.info(`👨‍🔧 Tech(s): ${invoiceInfo.techs.map((t: any) => `${t.name}, ${t.title}`).join(' • ')}`);
    console.info(`📍 Lieu: ${invoiceInfo.interventionLocation}`);

    // Calculer totaux
    const subtotalCents = lineItems.reduce((sum: number, item: any) => sum + item.totalCents, 0);
    const discountCents = discountPercent > 0 
      ? Math.round(subtotalCents * (discountPercent / 100)) 
      : 0;
    const taxableAmount = subtotalCents - discountCents;
    const tpsCents = Math.round(taxableAmount * 0.05);
    const tvqCents = Math.round(taxableAmount * 0.09975);
    const totalCents = taxableAmount + tpsCents + tvqCents;

    console.info(`💰 Montants:`);
    console.info(`   Sous-total: ${(subtotalCents / 100).toFixed(2)} $`);
    if (discountCents > 0) {
      console.info(`   Rabais (${discountPercent}%): -${(discountCents / 100).toFixed(2)} $`);
    }
    console.info(`   TPS: ${(tpsCents / 100).toFixed(2)} $`);
    console.info(`   TVQ: ${(tvqCents / 100).toFixed(2)} $`);
    console.info(`   TOTAL: ${(totalCents / 100).toFixed(2)} $`);

    // 1. Créer invoice en DB
    const invoiceId = nanoid();
    const invoiceNumber = `FAC-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    const now = Math.floor(Date.now() / 1000);
    const dueDateUnix = now + termsNet * 24 * 60 * 60;

    console.info('\n📝 Step 1: Creating invoice in DB...');
    console.info(`   Invoice ID: ${invoiceId}`);
    console.info(`   Invoice #: ${invoiceNumber}`);

    await db.insert(invoice).values({
      id: invoiceId,
      invoiceNumber,
      incidentId,
      
      // Client snapshot (éditable par comptable)
      clientCompany: invoiceInfo.clientCompany,
      clientContact: invoiceInfo.techs.map((t: any) => t.name).join(', ') || null,
      clientEmail: null, // TODO: Ajouter email client
      clientPhone: null, // TODO: Ajouter phone client
      clientAddress: invoiceInfo.interventionLocation,
      
      // Intervention details
      interventionLocation: invoiceInfo.interventionLocation,
      unitNumber: invoiceInfo.unitNumber || null,
      problemDescription: invoiceInfo.problemDescription,
      techNames: invoiceInfo.techs.map((t: any) => `${t.name}, ${t.title}`).join(' • '),
      interventionDate: sql`${Math.floor(new Date(invoiceInfo.interventionDate).getTime() / 1000)}`,
      
      // Status
      status: 'generated', // Prête à être envoyée
      
      // Line items
      lineItems: JSON.stringify(lineItems),
      adjustments: JSON.stringify([]), // TODO: Ajustements
      
      // Montants
      subtotalCents,
      discountPercent: discountPercent || 0,
      discountCents: discountCents || 0,
      tpsCents,
      tvqCents,
      totalCents,
      
      // Terms
      termsNet,
      dueDate: sql`${dueDateUnix}`,
      notes: notes || null,
      
      // QuickBooks (mock)
      quickbooksId: null,
      quickbooksSyncedAt: null,
      
      // Email (mock)
      emailSentAt: null,
      pdfUrl: null,
      
      // Tracking (qui a créé la facture)
      createdBy: session.user.id,
      
      // Timestamps
      createdAt: sql`${now}`,
      updatedAt: sql`${now}`,
      generatedAt: sql`${now}`,
    });

    console.info('   ✅ Invoice created in DB');

    // 2. Push QuickBooks (MOCK)
    console.info('\n📤 Step 2: Pushing to QuickBooks (MOCK)...');
    console.info('   [MOCK] API Call: POST /quickbooks/invoice');
    console.info('   [MOCK] Payload: { customer, items, total, terms }');
    console.info('   [MOCK] Response: { id: "QB-12345", status: "success" }');
    console.info('   ✅ QuickBooks push mocked');

    // 3. Générer PDF (MOCK)
    console.info('\n📄 Step 3: Generating PDF (MOCK)...');
    console.info('   [MOCK] Template: invoice-template.html');
    console.info('   [MOCK] Output: /invoices/FAC-2025-XXXXX.pdf');
    console.info('   ✅ PDF generation mocked');

    // 4. Email Client (MOCK)
    console.info('\n📧 Step 4: Sending email to client (MOCK)...');
    console.info('   [MOCK] Via QuickBooks API or direct');
    console.info(`   [MOCK] To: ${invoiceInfo.clientCompany}`);
    console.info('   [MOCK] Subject: Facture MAD Services - ' + invoiceNumber);
    console.info('   [MOCK] Attachment: FAC-2025-XXXXX.pdf');
    console.info('   ✅ Email send mocked');

    // 5. Transférer Hot Potato → Recevables (même user comptable, stage différent)
    console.info('\n🔄 Step 5: Transferring to Receivables stage...');
    
    // Update responsibility chain (only the active record)
    const [activeResponsibility] = await db
      .select({ id: responsibilityChain.id })
      .from(responsibilityChain)
      .where(
        and(
          eq(responsibilityChain.incidentId, incidentId),
          isNull(responsibilityChain.handoffAt)
        )
      )
      .limit(1);

    if (activeResponsibility) {
      await db
        .update(responsibilityChain)
        .set({
          stage: 'client_payment_pending',
          currentHolderRole: 'accounting',
          handoffAt: null,
          updatedAt: sql`${now}`,
          overdueAt: sql`${dueDateUnix}`,
          expectedHandoffMinutes: termsNet * 24 * 60,
        })
        .where(eq(responsibilityChain.id, activeResponsibility.id));
    } else {
      console.info('   ⚠️ No active responsibility chain record found to update');
    }

    console.info('   ✅ Stage changed to client_payment_pending (Recevables)');
    console.info('   ℹ️  Reste avec comptable (onglet Recevables)');
    console.info(`   Deadline: Net ${termsNet} (${termsNet} jours)`);

    // 6. Scheduler Rappels (MOCK)
    console.info('\n⏰ Step 6: Scheduling payment reminders (MOCK)...');
    console.info(`   [MOCK] Terms: Net ${termsNet}`);
    
    if (termsNet === 10) {
      console.info('   [MOCK] Reminder J-3: Warning');
      console.info('   [MOCK] Reminder J-1: Due soon');
      console.info('   [MOCK] Reminder J+1: Overdue');
    } else if (termsNet === 30) {
      console.info('   [MOCK] Reminder J-7: Warning');
      console.info('   [MOCK] Reminder J-3: Due soon');
      console.info('   [MOCK] Reminder J+1: Overdue');
      console.info('   [MOCK] Reminder J+7: Urgent');
      console.info('   [MOCK] Reminder J+14: Critical');
    } else if (termsNet === 60) {
      console.info('   [MOCK] Reminder J-14: Warning');
      console.info('   [MOCK] Reminder J-7: Due soon');
      console.info('   [MOCK] Reminder J+1: Overdue');
      console.info('   [MOCK] Reminder J+14: Urgent');
      console.info('   [MOCK] Reminder J+30: Critical');
    }
    
    console.info('   ✅ Reminders scheduled (mock)');

    console.info('\n✅ ========== INVOICE FINALIZED ==========');
    console.info(`📊 Summary:`);
    console.info(`   Invoice #: ${invoiceNumber}`);
    console.info(`   Total: ${(totalCents / 100).toFixed(2)} $`);
    console.info(`   Status: generated`);
    console.info(`   QuickBooks: mocked`);
    console.info(`   Email: mocked`);
    console.info(`   Hot Potato: → Recevables (Net ${termsNet})`);
    console.info('==========================================\n');

    return NextResponse.json({
      success: true,
      invoiceId,
      invoiceNumber,
      message: 'Facture créée avec succès (intégrations mockées)',
      mock: {
        quickbooks: 'Logged only (no real push)',
        email: 'Logged only (no real send)',
        pdf: 'Logged only (no real generation)',
        reminders: 'Logged only (dashboard heatmap to implement)',
      },
    });
  } catch (error) {
    console.error('❌ Error finalizing invoice:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      error,
    });
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
