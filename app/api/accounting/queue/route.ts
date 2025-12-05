/**
 * GET /api/accounting/queue
 * 
 * Liste des interventions en attente de facturation (billing_pending)
 * Accessible aux: accounting, admin, superadmin
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident, responsibilityChain, user, invoice, faultDetermination } from '@/db/schema';
import { eq, and, or, isNull, inArray, sql } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';
import { hydrateInterventionContext } from '@/lib/services/intervention-state-machine';
import { calculateBillableTime, calculateBillableKm, generateInvoiceLines, applyFaultAdjustments, calculateInvoiceTotal } from '@/lib/services/billing-calculator';
import type { BillingQueueItem } from '@/lib/types/billing';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);

    // Auth check - seulement accounting, admin, superadmin
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Role accounting, admin ou superadmin requis' },
        { status: 403 }
      );
    }

    // Query params
    const { searchParams } = new URL(request.url);
    const branchId = searchParams.get('branchId');
    const statusFilter = searchParams.get('status'); // 'pending', 'overdue', 'all'
    const sortBy = searchParams.get('sortBy') || 'urgency'; // 'urgency', 'value', 'date'
    const showTestData = searchParams.get('showTestData') === 'true'; // Dev mode flag

    // Récupère toutes les responsibilités billing_pending
    const responsibilities = await db
      .select({
        id: responsibilityChain.id,
        incidentId: responsibilityChain.incidentId,
        currentHolder: responsibilityChain.currentHolder,
        stage: responsibilityChain.stage,
        receivedAt: responsibilityChain.receivedAt,
        overdueAt: responsibilityChain.overdueAt,
        isOverdue: responsibilityChain.isOverdue,
        
        // Incident data
        incident: {
          id: incident.id,
          clientCompany: incident.clientCompany,
          problemNature: incident.problemNature,
          assignedTechId: incident.assignedTechId,
          completedAt: incident.completedAt,
          stateContext: incident.stateContext,
          branchId: incident.branchId,
          isTestData: incident.isTestData, // 2025-11-20: Flag test data
        },
        
        // Tech data
        tech: {
          id: user.id,
          name: user.name,
        },
      })
      .from(responsibilityChain)
      .leftJoin(incident, eq(incident.id, responsibilityChain.incidentId))
      .leftJoin(user, eq(user.id, incident.assignedTechId))
      .where(
        and(
          // 2025-11-20: Inclure billing ET client_payment (facturation ET recevables)
          or(
            eq(responsibilityChain.stage, 'billing_pending'),
            eq(responsibilityChain.stage, 'client_payment_pending')
          ),
          // Note: On n'exclut PAS handoffAt car pour recevables, c'est transféré à comptable
          // avec handoffAt set mais currentHolderRole reste 'accounting'
          branchId ? eq(incident.branchId, branchId) : undefined,
          // Filtrer test data selon DevMode (2025-11-20)
          // Si showTestData=false, exclure incidents avec isTestData=true
          showTestData ? undefined : eq(incident.isTestData, false),
          // Filtrer incidents supprimés (2025-11-21)
          sql`${incident.deletedAt} IS NULL`
        )
      );

    const incidentIds = responsibilities
      .map((resp) => resp.incident?.id)
      .filter((id): id is string => Boolean(id));

    const invoicesByIncident = new Map<string, typeof invoice.$inferSelect>();
    const faultsByIncident = new Map<string, typeof faultDetermination.$inferSelect>();

    if (incidentIds.length > 0) {
      const [invoiceRows, faultRows] = await Promise.all([
        db
          .select()
          .from(invoice)
          .where(inArray(invoice.incidentId, incidentIds)),
        db
          .select()
          .from(faultDetermination)
          .where(inArray(faultDetermination.incidentId, incidentIds)),
      ]);

      for (const row of invoiceRows) {
        invoicesByIncident.set(row.incidentId, row);
      }

      for (const row of faultRows) {
        if (!faultsByIncident.has(row.incidentId)) {
          faultsByIncident.set(row.incidentId, row);
        }
      }
    }

    // Transform en BillingQueueItems
    const items = (await Promise.all(
      responsibilities.map(async (resp) => {
        if (!resp.incident) {
          return null;
        }

        const incidentId = resp.incident.id;
        const context = resp.incident.stateContext
          ? hydrateInterventionContext(JSON.parse(resp.incident.stateContext as string))
          : null;

        // Calculs billables
        let billableMinutes = 0;
        let billableKm = 0;
        let estimatedTotalCents = 0;

        if (context) {
          try {
            // Calculs billables - peut échouer si données GPS manquantes ou context invalide
            // Ajouté try-catch le 2025-11-20 pour graceful degradation
            const timeBreakdown = calculateBillableTime(context);
            const kmBreakdown = await calculateBillableKm(resp.incidentId);
            
            billableMinutes = timeBreakdown.totalBillableMinutes;
            billableKm = kmBreakdown.totalKm;

            // Estimation rapide
            const lineItems = await generateInvoiceLines(resp.incidentId, context);
            const adjustments = await applyFaultAdjustments(resp.incidentId, context);
            const totals = calculateInvoiceTotal(lineItems, adjustments, 0);
            estimatedTotalCents = totals.totalCents;
          } catch (calcError) {
            console.error(`Error calculating billing for incident ${resp.incidentId}:`, calcError);
            // Continue avec valeurs par défaut (0) - permet à la queue de charger même si calculs échouent
          }
        }

        // Check si facture existe déjà (draft)
        const existingInvoice = invoicesByIncident.get(incidentId) ?? null;

        // Check fault determination
        const incidentFault = faultsByIncident.get(incidentId) ?? null;
        const hasFaultDetermination = Boolean(incidentFault);
        const faultParty = incidentFault?.faultParty;

        // Calcule time remaining
        const now = Date.now();
        const deadlineTime = new Date(resp.overdueAt).getTime();
        const timeRemainingMinutes = Math.round((deadlineTime - now) / 1000 / 60);

        // Urgency level
        let urgencyLevel: 'critical' | 'urgent' | 'normal' = 'normal';
        if (resp.isOverdue) {
          urgencyLevel = 'critical';
        } else if (timeRemainingMinutes < 240) {
          // Moins de 4h
          urgencyLevel = 'urgent';
        }

        return {
          incidentId: resp.incidentId,
          invoiceId: existingInvoice?.id,
          clientCompany: resp.incident.clientCompany,
          problemNature: resp.incident.problemNature,
          techName: resp.tech?.name || 'Inconnu',
          techId: resp.incident.assignedTechId || '',
          completedAt: resp.incident.completedAt ? new Date(resp.incident.completedAt) : new Date(),
          
          // Responsibility (2025-11-20: Ajout stage pour filtrage onglets)
          stage: resp.stage, // ← AJOUTÉ pour filtrage Facturation vs Recevables
          receivedAt: new Date(resp.receivedAt),
          originalDeadline: new Date(resp.overdueAt),
          currentDeadline: new Date(resp.overdueAt), // TODO: Ajuster si snoozed
          timeRemainingMinutes,
          isOverdue: Boolean(resp.isOverdue),
          isSnoozed: false, // TODO: Check snooze log
          
          // Billing
          estimatedTotalCents,
          billableMinutes,
          billableKm,
          hasFaultDetermination,
          faultParty: faultParty as any,
          
          // Actions
          canGenerate: !existingInvoice || existingInvoice.status === 'draft',
          canSend: existingInvoice?.status === 'generated',
          urgencyLevel,
          
          // Dev/Test flag (2025-11-20)
          isTestData: Boolean(resp.incident.isTestData),
        };
      })
    )).filter(Boolean) as BillingQueueItem[];

    // Filtrer selon status
    let filteredItems = items;
    if (statusFilter === 'overdue') {
      filteredItems = items.filter((item) => item.isOverdue);
    } else if (statusFilter === 'pending') {
      filteredItems = items.filter((item) => !item.isOverdue);
    }

    // Trier
    if (sortBy === 'urgency') {
      filteredItems.sort((a, b) => {
        const urgencyOrder = { critical: 0, urgent: 1, normal: 2 };
        return urgencyOrder[a.urgencyLevel] - urgencyOrder[b.urgencyLevel];
      });
    } else if (sortBy === 'value') {
      filteredItems.sort((a, b) => b.estimatedTotalCents - a.estimatedTotalCents);
    } else if (sortBy === 'date') {
      filteredItems.sort(
        (a, b) => a.completedAt.getTime() - b.completedAt.getTime()
      );
    }

    // Métriques
    const metrics = {
      total: items.length,
      overdue: items.filter((i) => i.isOverdue).length,
      urgent: items.filter((i) => i.urgencyLevel === 'urgent').length,
      estimatedRevenueCents: items.reduce((sum, i) => sum + i.estimatedTotalCents, 0),
    };

    return NextResponse.json({
      items: filteredItems,
      metrics,
    });
  } catch (error) {
    // Logging amélioré le 2025-11-20 pour faciliter debugging
    // Affiche le message d'erreur complet et la stack trace
    console.error('Error fetching billing queue:', error);
    console.error('Full error details:', JSON.stringify(error, null, 2));
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        message: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
