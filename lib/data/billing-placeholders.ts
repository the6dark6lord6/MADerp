/**
 * Billing Placeholders
 * 
 * Données de test pour développement UI comptable
 * Visible SEULEMENT quand Dev Mode actif
 */

import type { BillingQueueItem } from '@/lib/types/billing';

/**
 * Calcule les dates pour les placeholders (relatif à maintenant)
 */
function getRelativeDate(minutesAgo: number): Date {
  return new Date(Date.now() - minutesAgo * 60 * 1000);
}

/**
 * Calcule deadline 24h ouvrables (simplifié pour placeholders)
 */
function getBillingDeadline(completedAt: Date): Date {
  // Simplifié: +3 jours ouvrables (24h = 2.67 jours)
  const deadline = new Date(completedAt);
  let daysAdded = 0;
  
  while (daysAdded < 3) {
    deadline.setDate(deadline.getDate() + 1);
    const dayOfWeek = deadline.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Skip weekends
      daysAdded++;
    }
  }
  
  // Set à 17h00
  deadline.setHours(17, 0, 0, 0);
  return deadline;
}

/**
 * Calcule temps restant et statut overdue
 */
function getTimeStatus(deadline: Date) {
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  const diffMinutes = Math.floor(diffMs / (60 * 1000));
  
  return {
    timeRemainingMinutes: diffMinutes,
    isOverdue: diffMinutes < 0,
  };
}

/**
 * Détermine niveau d'urgence basé sur temps restant
 */
function getUrgencyLevel(timeRemainingMinutes: number): 'critical' | 'urgent' | 'normal' {
  if (timeRemainingMinutes < 0) return 'critical'; // Overdue
  if (timeRemainingMinutes < 120) return 'urgent'; // < 2h
  return 'normal';
}

/**
 * Placeholders interventions billing_pending
 * 
 * Mix de cas variés:
 * - Overdue critical (rouge)
 * - Urgent proche deadline (orange)
 * - Normal avec temps (vert)
 * - Snoozed avec raison (bleu)
 * - Avec/sans fault determination
 * - Valeurs variées (petit/moyen/gros)
 */
export const BILLING_QUEUE_PLACEHOLDERS: BillingQueueItem[] = [
  // 1. OVERDUE CRITICAL - Gros montant, délai dépassé
  {
    incidentId: 'placeholder-001',
    clientCompany: 'Transport Bolduc Inc.',
    problemNature: 'Système hydraulique défaillant',
    techName: 'Marc Tremblay',
    techId: 'tech-placeholder-1',
    stage: 'billing_pending',
    completedAt: getRelativeDate(5000), // Complété il y a 3.5 jours
    receivedAt: getRelativeDate(5000),
    originalDeadline: getRelativeDate(500), // Deadline dépassée depuis 8h
    currentDeadline: getRelativeDate(500),
    ...getTimeStatus(getRelativeDate(500)),
    isSnoozed: false,
    estimatedTotalCents: 127500, // $1,275.00
    billableMinutes: 180, // 3h
    billableKm: 85,
    hasFaultDetermination: true,
    faultParty: 'client',
    canGenerate: true,
    canSend: true,
    urgencyLevel: 'critical',
  },

  // 2. URGENT - Dans 1h30, moyen montant
  {
    incidentId: 'placeholder-002',
    clientCompany: 'Excavation Lapointe',
    problemNature: 'Fuite hydraulique majeure',
    techName: 'Sophie Gagnon',
    techId: 'tech-placeholder-2',
    stage: 'billing_pending',
    completedAt: getRelativeDate(2800), // Complété il y a ~2 jours
    receivedAt: getRelativeDate(2800),
    originalDeadline: new Date(Date.now() + 90 * 60 * 1000), // Dans 1h30
    currentDeadline: new Date(Date.now() + 90 * 60 * 1000),
    timeRemainingMinutes: 90,
    isOverdue: false,
    isSnoozed: false,
    estimatedTotalCents: 68900, // $689.00
    billableMinutes: 95,
    billableKm: 42,
    hasFaultDetermination: false,
    canGenerate: true,
    canSend: true,
    urgencyLevel: 'urgent',
  },

  // 3. SNOOZED - Attente info client, petit montant
  {
    incidentId: 'placeholder-003',
    clientCompany: 'Construction Roy',
    problemNature: 'Pneu crevé',
    techName: 'Jean-François Côté',
    techId: 'tech-placeholder-3',
    stage: 'billing_pending',
    completedAt: getRelativeDate(3600), // Complété il y a 2.5 jours
    receivedAt: getRelativeDate(3600),
    originalDeadline: getRelativeDate(200),
    currentDeadline: new Date(Date.now() + 480 * 60 * 1000), // Snoozed +8h
    timeRemainingMinutes: 480,
    isOverdue: false,
    isSnoozed: true,
    snoozeReason: '📞 Attente info client - Numéro de commande manquant',
    estimatedTotalCents: 24500, // $245.00
    billableMinutes: 35,
    billableKm: 15,
    hasFaultDetermination: false,
    canGenerate: false, // Bloqué par info manquante
    canSend: false,
    urgencyLevel: 'normal',
  },

  // 4. NORMAL - Beaucoup de temps, avec fault MAD absorb
  {
    incidentId: 'placeholder-004',
    clientCompany: 'Foresterie Dubois',
    problemNature: 'Erreur diagnostic - Mauvaise pièce installée',
    techName: 'Marc Tremblay',
    techId: 'tech-placeholder-1',
    stage: 'billing_pending',
    completedAt: getRelativeDate(1200), // Complété il y a 20h
    receivedAt: getRelativeDate(1200),
    originalDeadline: new Date(Date.now() + 1200 * 60 * 1000), // Dans 20h
    currentDeadline: new Date(Date.now() + 1200 * 60 * 1000),
    timeRemainingMinutes: 1200,
    isOverdue: false,
    isSnoozed: false,
    estimatedTotalCents: 45000, // $450.00 - Réduit par ajustement fault
    billableMinutes: 60, // Temps réduit (original: 120 min)
    billableKm: 55,
    hasFaultDetermination: true,
    faultParty: 'mad', // MAD absorbe une partie
    canGenerate: true,
    canSend: true,
    urgencyLevel: 'normal',
  },

  // 5. OVERDUE - Complexité, snoozed mais toujours overdue
  {
    incidentId: 'placeholder-005',
    clientCompany: 'Transport Intermodal QC',
    problemNature: 'Problème électrique intermittent - Multiples systèmes',
    techName: 'Sophie Gagnon',
    techId: 'tech-placeholder-2',
    stage: 'billing_pending',
    completedAt: getRelativeDate(6000), // Complété il y a 4+ jours
    receivedAt: getRelativeDate(6000),
    originalDeadline: getRelativeDate(1500),
    currentDeadline: getRelativeDate(100), // Snoozed mais encore overdue
    timeRemainingMinutes: -100,
    isOverdue: true,
    isSnoozed: true,
    snoozeReason: '🔍 Complexité inhabituelle - Besoin guidance tarification',
    estimatedTotalCents: 195000, // $1,950.00 - Gros montant complexe
    billableMinutes: 240, // 4h
    billableKm: 120,
    hasFaultDetermination: true,
    faultParty: 'split', // Split 50/50
    canGenerate: true,
    canSend: false, // Besoin approbation
    urgencyLevel: 'critical',
  },

  // 6. URGENT - Proche deadline, moyen-élevé
  {
    incidentId: 'placeholder-006',
    clientCompany: 'Carrière St-Laurent',
    problemNature: 'Système de freinage défectueux',
    techName: 'Jean-François Côté',
    techId: 'tech-placeholder-3',
    stage: 'billing_pending',
    completedAt: getRelativeDate(2500),
    receivedAt: getRelativeDate(2500),
    originalDeadline: new Date(Date.now() + 75 * 60 * 1000), // Dans 1h15
    currentDeadline: new Date(Date.now() + 75 * 60 * 1000),
    timeRemainingMinutes: 75,
    isOverdue: false,
    isSnoozed: false,
    estimatedTotalCents: 98700, // $987.00
    billableMinutes: 145,
    billableKm: 68,
    hasFaultDetermination: true,
    faultParty: 'client',
    canGenerate: true,
    canSend: true,
    urgencyLevel: 'urgent',
  },

  // 7. NORMAL - Simple, petit montant, beaucoup de temps
  {
    incidentId: 'placeholder-007',
    clientCompany: 'Déneigement Côté',
    problemNature: 'Changement huile + inspection',
    techName: 'Marc Tremblay',
    techId: 'tech-placeholder-1',
    stage: 'billing_pending',
    completedAt: getRelativeDate(600), // Complété il y a 10h
    receivedAt: getRelativeDate(600),
    originalDeadline: new Date(Date.now() + 1800 * 60 * 1000), // Dans 30h
    currentDeadline: new Date(Date.now() + 1800 * 60 * 1000),
    timeRemainingMinutes: 1800,
    isOverdue: false,
    isSnoozed: false,
    estimatedTotalCents: 32500, // $325.00
    billableMinutes: 45,
    billableKm: 25,
    hasFaultDetermination: false,
    canGenerate: true,
    canSend: true,
    urgencyLevel: 'normal',
  },

  // 8. SNOOZED - Attente approbation, montant élevé
  {
    incidentId: 'placeholder-008',
    clientCompany: 'Groupe Minier Noranda',
    problemNature: 'Réparation transmission - Pièces coûteuses',
    techName: 'Sophie Gagnon',
    techId: 'tech-placeholder-2',
    stage: 'billing_pending',
    completedAt: getRelativeDate(3000),
    receivedAt: getRelativeDate(3000),
    originalDeadline: getRelativeDate(400),
    currentDeadline: new Date(Date.now() + 240 * 60 * 1000), // Snoozed +4h
    timeRemainingMinutes: 240,
    isOverdue: false,
    isSnoozed: true,
    snoozeReason: '⏸️ Attente approbation - Montant >$1500 requiert validation',
    estimatedTotalCents: 187500, // $1,875.00
    billableMinutes: 210,
    billableKm: 95,
    hasFaultDetermination: true,
    faultParty: 'client',
    canGenerate: true,
    canSend: false, // Bloqué par approbation
    urgencyLevel: 'normal',
  },

  // 9. NORMAL - Fault tech, ajustement appliqué
  {
    incidentId: 'placeholder-009',
    clientCompany: 'Transport Express 440',
    problemNature: 'Outils oubliés - Retour nécessaire',
    techName: 'Jean-François Côté',
    techId: 'tech-placeholder-3',
    stage: 'billing_pending',
    completedAt: getRelativeDate(800),
    receivedAt: getRelativeDate(800),
    originalDeadline: new Date(Date.now() + 1500 * 60 * 1000), // Dans 25h
    currentDeadline: new Date(Date.now() + 1500 * 60 * 1000),
    timeRemainingMinutes: 1500,
    isOverdue: false,
    isSnoozed: false,
    estimatedTotalCents: 41000, // $410.00 - Réduit (tech absorbe temps retour)
    billableMinutes: 55, // Temps réduit
    billableKm: 45, // KM retour non facturés
    hasFaultDetermination: true,
    faultParty: 'tech', // Tech en faute
    canGenerate: true,
    canSend: true,
    urgencyLevel: 'normal',
  },

  // 10. URGENT - Proche deadline, snoozed technique
  {
    incidentId: 'placeholder-010',
    clientCompany: 'Cimenterie Lafarge',
    problemNature: 'Courroie serpentine + tension',
    techName: 'Marc Tremblay',
    techId: 'tech-placeholder-1',
    stage: 'billing_pending',
    completedAt: getRelativeDate(2400),
    receivedAt: getRelativeDate(2400),
    originalDeadline: getRelativeDate(50),
    currentDeadline: new Date(Date.now() + 110 * 60 * 1000), // Snoozed +2h
    timeRemainingMinutes: 110,
    isOverdue: false,
    isSnoozed: true,
    snoozeReason: '🛠️ Problème technique - QuickBooks sync error, retry en cours',
    estimatedTotalCents: 56800, // $568.00
    billableMinutes: 75,
    billableKm: 38,
    hasFaultDetermination: false,
    canGenerate: true,
    canSend: false, // Bloqué temporairement
    urgencyLevel: 'urgent',
  },
];

/**
 * Métriques calculées des placeholders
 */
export function getBillingPlaceholderMetrics() {
  const overdue = BILLING_QUEUE_PLACEHOLDERS.filter(i => i.isOverdue).length;
  const urgent = BILLING_QUEUE_PLACEHOLDERS.filter(i => i.urgencyLevel === 'urgent').length;
  const total = BILLING_QUEUE_PLACEHOLDERS.length;
  const estimatedRevenueCents = BILLING_QUEUE_PLACEHOLDERS.reduce(
    (sum, item) => sum + item.estimatedTotalCents,
    0
  );

  return {
    total,
    overdue,
    urgent,
    estimatedRevenueCents,
  };
}

/**
 * Trie les placeholders selon la logique business
 */
export function sortBillingPlaceholders(
  items: BillingQueueItem[],
  sortBy: 'urgency' | 'value' | 'date'
): BillingQueueItem[] {
  const sorted = [...items];

  switch (sortBy) {
    case 'urgency':
      // Critical > Urgent > Normal, puis par temps restant
      sorted.sort((a, b) => {
        const urgencyOrder = { critical: 0, urgent: 1, normal: 2 };
        if (urgencyOrder[a.urgencyLevel] !== urgencyOrder[b.urgencyLevel]) {
          return urgencyOrder[a.urgencyLevel] - urgencyOrder[b.urgencyLevel];
        }
        return a.timeRemainingMinutes - b.timeRemainingMinutes;
      });
      break;

    case 'value':
      // Plus gros montants en premier
      sorted.sort((a, b) => b.estimatedTotalCents - a.estimatedTotalCents);
      break;

    case 'date':
      // Plus vieux d'abord (FIFO)
      sorted.sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());
      break;
  }

  return sorted;
}
