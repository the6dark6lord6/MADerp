/**
 * Responsibility Service
 * 
 * Gère la chaîne de responsabilité (bâton de relais / patate chaude)
 * Transfère automatiquement la responsabilité entre les acteurs
 */

import { db } from '@/lib/db';
import { responsibilityChain, user } from '@/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export interface TransferResponsibilityOptions {
  incidentId: string;
  fromUserId: string;
  toUserId: string;
  toRole: 'dispatcher' | 'tech' | 'client' | 'accounting' | 'aviseur' | 'admin';
  stage: 'incident_created' | 'assignment_pending' | 'tech_acceptance_pending' | 
         'tech_traveling' | 'tech_on_site' | 'tech_documentation_pending' | 
         'dispatcher_validation_pending' | 'billing_pending' | 
         'client_payment_pending' | 'completed';
  expectedHandoffMinutes: number;
  previousDurationMinutes?: number;
}

/**
 * Transfère la responsabilité à un nouvel acteur
 */
export async function transferResponsibility(options: TransferResponsibilityOptions) {
  const {
    incidentId,
    fromUserId,
    toUserId,
    toRole,
    stage,
    expectedHandoffMinutes,
    previousDurationMinutes,
  } = options;

  try {
    // Trouver le record actuel de responsabilité
    const currentResponsibility = await db
      .select()
      .from(responsibilityChain)
      .where(
        and(
          eq(responsibilityChain.incidentId, incidentId),
          eq(responsibilityChain.currentHolder, fromUserId)
        )
      )
      .limit(1);

    if (currentResponsibility.length > 0) {
      // Marquer l'ancien comme transféré
      await db
        .update(responsibilityChain)
        .set({
          handoffAt: new Date(),
          handoffToUserId: toUserId,
        })
        .where(eq(responsibilityChain.id, currentResponsibility[0].id));
    }

    // Créer un nouveau record de responsabilité
    const now = new Date();
    const overdueAt = new Date(now.getTime() + expectedHandoffMinutes * 60 * 1000);

    await db.insert(responsibilityChain).values({
      id: nanoid(),
      incidentId,
      currentHolder: toUserId,
      currentHolderRole: toRole,
      stage,
      receivedAt: now,
      expectedHandoffMinutes,
      overdueAt,
      isOverdue: false,
      previousHolder: fromUserId,
      previousHolderDurationMinutes: previousDurationMinutes || 0,
      escalated: false,
      updatedAt: now,
    });

    console.info(`✅ Responsibility transferred: ${stage} → ${toRole} (${toUserId})`);

    return { success: true };
  } catch (error) {
    console.error('Error transferring responsibility:', error);
    throw error;
  }
}

/**
 * Transfère automatiquement à la facturation après complétion
 * 
 * 2025-11-20: Recherche d'abord un user avec role 'accounting',
 * sinon fallback sur 'admin'
 */
export async function transferToBilling(incidentId: string, techId: string) {
  // Option 1: Chercher un utilisateur avec role 'accounting'
  let accountingUsers = await db
    .select()
    .from(user)
    .where(eq(user.role, 'accounting'))
    .limit(1);

  // Option 2 (Fallback): Si aucun comptable, utiliser un admin
  if (accountingUsers.length === 0) {
    console.warn('⚠️ No accounting user found, using admin as fallback');
    accountingUsers = await db
      .select()
      .from(user)
      .where(eq(user.role, 'admin'))
      .limit(1);
  }

  if (accountingUsers.length === 0) {
    console.error('❌ No accounting or admin user found, skipping billing transfer');
    return { success: false, error: 'No accounting user' };
  }

  const accountingUserId = accountingUsers[0].id;
  const accountingUserName = accountingUsers[0].name;

  // Transférer la responsabilité
  await transferResponsibility({
    incidentId,
    fromUserId: techId,
    toUserId: accountingUserId,
    toRole: 'accounting',
    stage: 'billing_pending',
    expectedHandoffMinutes: 1440, // 24 heures (SLA facturation)
  });

  console.info(`💰 Hot Potato transferred: Tech → Accounting (${accountingUserName})`);
  console.info(`📋 Incident ${incidentId} now in billing queue (SLA: 24h)`);

  return { success: true, accountingUserId, accountingUserName };
}

/**
 * Obtient la responsabilité actuelle pour un incident
 */
export async function getCurrentResponsibility(incidentId: string) {
  const current = await db
    .select()
    .from(responsibilityChain)
    .where(
      and(
        eq(responsibilityChain.incidentId, incidentId),
        isNull(responsibilityChain.handoffAt)
      )
    )
    .limit(1);

  return current.length > 0 ? current[0] : null;
}

/**
 * Marque une responsabilité comme overdue
 */
export async function markAsOverdue(responsibilityId: string) {
  await db
    .update(responsibilityChain)
    .set({
      isOverdue: true,
      updatedAt: new Date(),
    })
    .where(eq(responsibilityChain.id, responsibilityId));
}
