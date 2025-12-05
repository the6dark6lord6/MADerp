/**
 * POST /api/accounting/invoice/create
 * 
 * Crée une nouvelle facture (draft ou generated)
 * Auto-génère le invoice number
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { invoice, incident } from '@/db/schema';
import { eq, sql, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { requireSession } from '@/lib/api/auth';
import { generateInvoiceNumber, calculateInvoiceTotal } from '@/lib/services/billing-calculator';
import type { InvoiceLineItem, InvoiceAdjustment } from '@/lib/types/billing';

interface CreateInvoiceBody {
  incidentId: string;
  lineItems: InvoiceLineItem[];
  adjustments?: InvoiceAdjustment[];
  notes?: string;
  discountPercent?: number;
  termsNet?: number;
  status: 'draft' | 'generated';
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);

    // Auth check
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body: CreateInvoiceBody = await request.json();
    const {
      incidentId,
      lineItems,
      adjustments = [],
      notes,
      discountPercent = 0,
      termsNet = 30,
      status,
    } = body;

    // Validation
    if (!incidentId || !lineItems || lineItems.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields: incidentId, lineItems' },
        { status: 400 }
      );
    }

    // Récupère l'incident pour info client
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

    // Calcule totaux
    const totals = calculateInvoiceTotal(lineItems, adjustments, discountPercent);

    // Génère invoice number
    const invoiceNumber = generateInvoiceNumber();

    // Calcule due date (termsNet jours après today)
    // Convert to unix timestamps for integer fields
    const issuedAtTs = status === 'generated' ? Math.floor(Date.now() / 1000) : null;
    const dueAtTs = issuedAtTs
      ? Math.floor((Date.now() + termsNet * 24 * 60 * 60 * 1000) / 1000)
      : null;
    const generatedAtDate = issuedAtTs ? new Date(issuedAtTs * 1000) : null;
    const dueDateValue = dueAtTs ? new Date(dueAtTs * 1000) : null;

    // Crée facture
    const invoiceId = nanoid();
    await db.insert(invoice).values({
      id: invoiceId,
      invoiceNumber,
      incidentId,

      // Client info (snapshot)
      clientCompany: inc.clientCompany,
      clientContact: inc.responsibleName,
      clientEmail: inc.clientEmail,
      clientPhone: inc.clientPhone,
      clientAddress: inc.locationAddress,

      // Status
      status,

      // Montants
      subtotalCents: totals.subtotalCents,
      tpsCents: totals.tpsCents,
      tvqCents: totals.tvqCents,
      totalCents: totals.totalCents,

      // Data
      lineItems: JSON.stringify(lineItems),
      adjustments: adjustments.length > 0 ? JSON.stringify(adjustments) : null,

      // Metadata
      notes,
      termsNet,
      discountPercent,

      // Dates (timestamps)
      generatedAt: generatedAtDate,
      dueDate: dueDateValue,

      // Tracking
      createdBy: session.user.id,

      // Timestamps (use defaults)
      // createdAt, updatedAt auto-set by schema defaults
    });

    // Récupère la facture créée
    const created = await db
      .select()
      .from(invoice)
      .where(eq(invoice.id, invoiceId))
      .limit(1);

    return NextResponse.json({
      invoice: created[0],
      invoiceNumber,
      totals,
    });
  } catch (error) {
    console.error('Error creating invoice:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
