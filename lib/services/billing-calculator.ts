/**
 * Billing Calculator Service
 * 
 * Calculs automatiques pour la facturation basés sur:
 * - State machine context (temps par phase)
 * - GPS tracking (kilométrage)
 * - Fault determination (ajustements)
 * 
 * Tous les montants en CENTS pour éviter erreurs float
 */

/**
 * IMPORTANT: Import 'asc' pour orderBy()
 * Drizzle ORM requiert asc() ou desc() pour les tris
 * Ajouté le 2025-11-20 pour fixer l'erreur SQL dans calculateBillableKm
 */
import { db } from '@/lib/db';
import { gpsTrackingPoint, faultDetermination } from '@/db/schema';
import { eq, and, asc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { InterventionContext } from './intervention-state-machine';
import type {
  InvoiceLineItem,
  InvoiceAdjustment,
  BillingTimeBreakdown,
  BillingKmBreakdown,
  BillingRates,
  InvoiceTotals,
} from '@/lib/types/billing';
import { DEFAULT_BILLING_RATES } from '@/lib/types/billing';

// Re-export for convenience
export { DEFAULT_BILLING_RATES };

/**
 * Calcule le temps billable par phase depuis le context
 */
export function calculateBillableTime(context: InterventionContext): BillingTimeBreakdown {
  const toMinutes = (start: any, end: any): number => {
    if (!start || !end) return 0;
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    return Math.max(0, (endTime - startTime) / 1000 / 60);
  };

  // Assessment
  const assessmentMinutes = toMinutes(
    context.assessmentStartTime,
    context.diagnosticStartTime || context.completedTime
  );

  // Diagnostic (peut être multiple cycles)
  const diagnosticMinutes = toMinutes(
    context.diagnosticStartTime,
    context.repairStartTime || context.finalizationStartTime
  );

  // Repair (peut être multiple cycles)
  const repairMinutes = toMinutes(
    context.repairStartTime,
    context.finalizationStartTime
  );

  // Finalization
  const finalizationMinutes = toMinutes(
    context.finalizationStartTime,
    context.travelBackStartTime || context.completedTime
  );

  // Travel (non-billable généralement)
  const travelToSiteMinutes = toMinutes(
    context.travelForthStartTime,
    context.assessmentStartTime
  );

  const travelToBaseMinutes = toMinutes(
    context.travelBackStartTime,
    context.completedTime
  );

  const totalBillableMinutes =
    assessmentMinutes +
    diagnosticMinutes +
    repairMinutes +
    finalizationMinutes;

  const totalNonBillableMinutes = travelToSiteMinutes + travelToBaseMinutes;

  return {
    assessmentMinutes: Math.round(assessmentMinutes),
    diagnosticMinutes: Math.round(diagnosticMinutes),
    repairMinutes: Math.round(repairMinutes),
    finalizationMinutes: Math.round(finalizationMinutes),
    totalBillableMinutes: Math.round(totalBillableMinutes),
    totalNonBillableMinutes: Math.round(totalNonBillableMinutes),
    travelToSiteMinutes: Math.round(travelToSiteMinutes),
    travelToBaseMinutes: Math.round(travelToBaseMinutes),
  };
}

/**
 * Calcule le kilométrage billable depuis le GPS tracking
 * Utilise la formule de Haversine pour distances précises
 */
export async function calculateBillableKm(incidentId: string): Promise<BillingKmBreakdown> {
  // Récupère tous les points GPS pour cet incident
  // IMPORTANT: orderBy() requiert asc() ou desc(), pas juste le nom de colonne
  // Fix 2025-11-20: Ajout de asc() pour éviter erreur SQL
  const points = await db
    .select()
    .from(gpsTrackingPoint)
    .where(eq(gpsTrackingPoint.incidentId, incidentId))
    .orderBy(asc(gpsTrackingPoint.timestamp));

  if (points.length < 2) {
    return {
      travelToSiteKm: 0,
      travelToBaseKm: 0,
      totalKm: 0,
    };
  }

  // Fonction Haversine pour calculer distance entre 2 points GPS
  const haversineDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
    const R = 6371; // Rayon terre en km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Calcule distance totale
  let totalDistance = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dist = haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng);
    totalDistance += dist;
  }

  // Pour MVP: Distance totale divisée par 2 (aller + retour approximatif)
  // TODO: Phase 2 - Séparer réellement aller vs retour basé sur geofence events
  const halfDistance = totalDistance / 2;

  return {
    travelToSiteKm: Math.round(halfDistance * 10) / 10, // 1 décimale
    travelToBaseKm: Math.round(halfDistance * 10) / 10,
    totalKm: Math.round(totalDistance * 10) / 10,
  };
}

/**
 * Arrondit les heures par tranches de 15 minutes (0.25h) à la hausse
 * Ex: 1.1h → 1.25h, 2.3h → 2.5h
 */
function roundUpToQuarterHour(minutes: number): number {
  if (minutes === 0) return 0;
  // Arrondir à la hausse par tranche de 15 min
  const roundedMinutes = Math.ceil(minutes / 15) * 15;
  return roundedMinutes / 60; // Convertir en heures
}

/**
 * Génère les lignes de facturation automatiquement
 * 
 * RÈGLES 2025-11-20:
 * - Main-d'œuvre sur place: minimum 1h, arrondi par 0.25h
 * - Temps de déplacement: séparé, arrondi par 0.25h
 * - Déplacement km: comme avant
 * - Tout en format heures
 */
export async function generateInvoiceLines(
  incidentId: string,
  context: InterventionContext,
  rates: BillingRates = DEFAULT_BILLING_RATES
): Promise<InvoiceLineItem[]> {
  const timeBreakdown = calculateBillableTime(context);
  const kmBreakdown = await calculateBillableKm(incidentId);
  
  const lines: InvoiceLineItem[] = [];

  // Ligne 1: Main-d'œuvre SUR PLACE (assessment + diagnostic + repair + finalization)
  // MINIMUM 1h, arrondi par 0.25h
  if (timeBreakdown.totalBillableMinutes > 0) {
    const rawHours = timeBreakdown.totalBillableMinutes / 60;
    let billableHours = roundUpToQuarterHour(timeBreakdown.totalBillableMinutes);
    
    // Minimum 1h
    if (billableHours < 1.0) {
      billableHours = 1.0;
    }
    
    const totalCents = Math.round(billableHours * rates.laborRatePerHour);
    
    // Format description: "Main-d'œuvre - 1.75h" (toujours en heures)
    const hoursFormatted = billableHours.toFixed(2).replace(/\.?0+$/, ''); // Enlève .00 si entier

    lines.push({
      id: nanoid(),
      type: 'labor',
      description: `Main-d'œuvre sur place - ${hoursFormatted}h`,
      quantity: billableHours,
      unitPriceCents: rates.laborRatePerHour,
      totalCents,
      taxable: true,
      metadata: {
        rawMinutes: timeBreakdown.totalBillableMinutes,
        rawHours: Math.round(rawHours * 100) / 100,
        roundedHours: billableHours,
        minimumApplied: rawHours < 1.0,
        phaseBreakdown: {
          assessment: timeBreakdown.assessmentMinutes,
          diagnostic: timeBreakdown.diagnosticMinutes,
          repair: timeBreakdown.repairMinutes,
          finalization: timeBreakdown.finalizationMinutes,
        },
      },
    });
  }

  // Ligne 2: Temps de DÉPLACEMENT (travel time)
  // Arrondi par 0.25h, pas de minimum
  const totalTravelMinutes = timeBreakdown.travelToSiteMinutes + timeBreakdown.travelToBaseMinutes;
  if (totalTravelMinutes > 0) {
    const travelHours = roundUpToQuarterHour(totalTravelMinutes);
    const totalCents = Math.round(travelHours * rates.laborRatePerHour);
    
    const hoursFormatted = travelHours.toFixed(2).replace(/\.?0+$/, '');

    lines.push({
      id: nanoid(),
      type: 'labor',
      description: `Temps de déplacement - ${hoursFormatted}h`,
      quantity: travelHours,
      unitPriceCents: rates.laborRatePerHour,
      totalCents,
      taxable: true,
      metadata: {
        rawMinutes: totalTravelMinutes,
        rawHours: Math.round((totalTravelMinutes / 60) * 100) / 100,
        roundedHours: travelHours,
        toSiteMinutes: timeBreakdown.travelToSiteMinutes,
        toBaseMinutes: timeBreakdown.travelToBaseMinutes,
      },
    });
  }

  // Ligne 3: Kilométrage (distance parcourue)
  if (kmBreakdown.totalKm > 0) {
    const totalCents = Math.round(kmBreakdown.totalKm * rates.kmRate);

    lines.push({
      id: nanoid(),
      type: 'travel',
      description: `Déplacement - ${kmBreakdown.totalKm} km`,
      quantity: kmBreakdown.totalKm,
      unitPriceCents: rates.kmRate,
      totalCents,
      taxable: true,
      metadata: {
        gpsDistance: kmBreakdown.totalKm,
        toSite: kmBreakdown.travelToSiteKm,
        toBase: kmBreakdown.travelToBaseKm,
      },
    });
  }

  // Ligne 4: Shop Supplies (3% sur main-d'œuvre + temps déplacement + km)
  const subtotalBeforeShop = lines.reduce((sum, line) => sum + line.totalCents, 0);
  if (subtotalBeforeShop > 0) {
    const shopSuppliesCents = Math.round(subtotalBeforeShop * 0.03);
    
    lines.push({
      id: nanoid(),
      type: 'materials',
      description: 'Shop Supplies (3% sur main-d\'œuvre + déplacement)',
      quantity: 1,
      unitPriceCents: shopSuppliesCents,
      totalCents: shopSuppliesCents,
      taxable: true,
      metadata: {
        isAutoCalculated: true,
        baseAmount: subtotalBeforeShop,
        calculationNote: 'Auto-calculé, éditable si nécessaire',
      },
    });
  }

  // Ligne 4: Frais de Service (basé sur heure intervention)
  // Détermine si jour ou nuit basé sur assessmentStartTime
  const assessmentStart = context.assessmentStartTime 
    ? new Date(context.assessmentStartTime) 
    : null;
  
  if (assessmentStart) {
    const hour = assessmentStart.getHours();
    const isNight = hour >= 19 || hour < 7; // 19h01-6h59 = nuit
    
    const serviceFee = isNight ? 17500 : 10000; // $175 nuit, $100 jour
    const timeLabel = isNight ? 'Nuit (19h01-6h59)' : 'Jour (7h-19h)';
    
    lines.push({
      id: nanoid(),
      type: 'custom',
      description: `Frais de Service - ${timeLabel}`,
      quantity: 1,
      unitPriceCents: serviceFee,
      totalCents: serviceFee,
      taxable: true,
      metadata: {
        timeOfDay: isNight ? 'night' : 'day',
        interventionHour: hour,
      },
    });
  }

  return lines;
}

/**
 * Applique les ajustements basés sur fault determination
 */
export async function applyFaultAdjustments(
  incidentId: string,
  context: InterventionContext,
  rates: BillingRates = DEFAULT_BILLING_RATES
): Promise<InvoiceAdjustment[]> {
  // Récupère fault determination si existe
  const faults = await db
    .select()
    .from(faultDetermination)
    .where(eq(faultDetermination.incidentId, incidentId));

  if (faults.length === 0) {
    return [];
  }

  const adjustments: InvoiceAdjustment[] = [];

  for (const fault of faults) {
    // Si client doit absorber = pas d'ajustement (on charge normalement)
    // Si MAD/Tech absorbe = crédit au client

    if (fault.madAbsorbs && fault.madAbsorbsAmount) {
      adjustments.push({
        id: nanoid(),
        type: 'credit',
        reason: `Crédit - ${getFaultScenarioLabel(fault.scenario)}`,
        amountCents: Math.round(fault.madAbsorbsAmount * 100),
        faultParty: 'mad',
        faultScenario: fault.scenario,
        evidenceUrls: [
          ...(fault.evidenceVideoUrls || []),
          ...(fault.evidencePhotoUrls || []),
        ],
      });
    }

    if (fault.techAbsorbs && fault.techAbsorbsAmount) {
      adjustments.push({
        id: nanoid(),
        type: 'credit',
        reason: `Crédit - Temps tech non-billable (${fault.scenario})`,
        amountCents: Math.round(fault.techAbsorbsAmount * 100),
        faultParty: 'tech',
        faultScenario: fault.scenario,
      });
    }

    // Si temps additionnel à cause de faute client = on peut charger extra
    if (fault.faultParty === 'client' && fault.additionalTimeMinutes) {
      const hours = fault.additionalTimeMinutes / 60;
      const amountCents = Math.round(hours * rates.laborRatePerHour);

      adjustments.push({
        id: nanoid(),
        type: 'debit',
        reason: `Temps additionnel - ${getFaultScenarioLabel(fault.scenario)}`,
        amountCents,
        faultParty: 'client',
        faultScenario: fault.scenario,
        metadata: {
          originalTimeMinutes: fault.additionalTimeMinutes,
        },
      });
    }
  }

  return adjustments;
}

/**
 * Calcule le total de la facture avec taxes
 */
export function calculateInvoiceTotal(
  lineItems: InvoiceLineItem[],
  adjustments: InvoiceAdjustment[] = [],
  discountPercent: number = 0,
  rates: BillingRates = DEFAULT_BILLING_RATES
): InvoiceTotals {
  // Sous-total des lignes
  const subtotalBeforeAdjustments = lineItems.reduce(
    (sum, item) => sum + item.totalCents,
    0
  );

  // Applique ajustements
  const adjustmentsTotal = adjustments.reduce((sum, adj) => {
    if (adj.type === 'credit') {
      return sum - adj.amountCents;
    } else if (adj.type === 'debit') {
      return sum + adj.amountCents;
    }
    return sum;
  }, 0);

  const subtotalAfterAdjustments = subtotalBeforeAdjustments + adjustmentsTotal;

  // Applique discount
  const discountCents = Math.round((subtotalAfterAdjustments * discountPercent) / 100);
  const subtotalCents = subtotalAfterAdjustments - discountCents;

  // Calcule taxes (seulement sur items taxable)
  const taxableAmount = lineItems
    .filter((item) => item.taxable)
    .reduce((sum, item) => sum + item.totalCents, 0);

  const tpsCents = Math.round((taxableAmount * rates.tpsPercent) / 100);
  const tvqCents = Math.round((taxableAmount * rates.tvqPercent) / 100);

  const totalCents = subtotalCents + tpsCents + tvqCents;

  return {
    subtotalCents,
    tpsCents,
    tvqCents,
    totalCents,
    discountCents: discountCents > 0 ? discountCents : undefined,
  };
}

/**
 * Helper: Format fault scenario pour affichage
 */
function getFaultScenarioLabel(scenario: string): string {
  const labels: Record<string, string> = {
    info_incomplete_client: 'Information incomplète client',
    info_incomplete_dispatcher: 'Information incomplète dispatcher',
    tech_unprepared: 'Tech non-préparé',
    external_factor: 'Facteur externe',
    complexity_underestimated: 'Complexité sous-estimée',
    equipment_failure: 'Équipement défectueux',
  };
  return labels[scenario] || scenario;
}

/**
 * Helper: Format cents en dollars
 */
export function formatCurrency(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency: 'CAD',
  }).format(dollars);
}

/**
 * Helper: Format minutes en heures:minutes
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  
  if (hours === 0) {
    return `${mins} min`;
  }
  
  return `${hours}h ${mins.toString().padStart(2, '0')}min`;
}

/**
 * Calcule la deadline de facturation (24h ouvrables)
 * Heures ouvrables: 8h-17h, Lun-Ven
 * Deadline toujours à 17h00
 */
export function calculateBillingDeadline(completedAt: Date): Date {
  const WORK_HOURS_PER_DAY = 9; // 8h-17h
  const WORK_START_HOUR = 8;
  const WORK_END_HOUR = 17;
  const REQUIRED_WORK_HOURS = 24;

  let deadline = new Date(completedAt);
  let hoursRemaining = REQUIRED_WORK_HOURS;

  // Ajuster à la prochaine heure ouvrable si en dehors
  const currentHour = deadline.getHours();
  const currentDay = deadline.getDay();

  // Si weekend, sauter au lundi 8h
  if (currentDay === 0) {
    // Dimanche → Lundi
    deadline.setDate(deadline.getDate() + 1);
    deadline.setHours(WORK_START_HOUR, 0, 0, 0);
  } else if (currentDay === 6) {
    // Samedi → Lundi
    deadline.setDate(deadline.getDate() + 2);
    deadline.setHours(WORK_START_HOUR, 0, 0, 0);
  } else if (currentHour < WORK_START_HOUR) {
    // Avant 8h → 8h aujourd'hui
    deadline.setHours(WORK_START_HOUR, 0, 0, 0);
  } else if (currentHour >= WORK_END_HOUR) {
    // Après 17h → 8h demain
    deadline.setDate(deadline.getDate() + 1);
    deadline.setHours(WORK_START_HOUR, 0, 0, 0);
  }

  // Ajouter 24h ouvrables
  while (hoursRemaining > 0) {
    const dayOfWeek = deadline.getDay();

    // Skip weekends
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      deadline.setDate(deadline.getDate() + 1);
      deadline.setHours(WORK_START_HOUR, 0, 0, 0);
      continue;
    }

    const currentHour = deadline.getHours();
    const hoursLeftInDay = WORK_END_HOUR - currentHour;

    if (hoursRemaining <= hoursLeftInDay) {
      // Finit aujourd'hui - deadline toujours à 17h00
      deadline.setHours(WORK_END_HOUR, 0, 0, 0);
      hoursRemaining = 0;
    } else {
      // Passe au jour suivant
      hoursRemaining -= hoursLeftInDay;
      deadline.setDate(deadline.getDate() + 1);
      deadline.setHours(WORK_START_HOUR, 0, 0, 0);
    }
  }

  // Force deadline à 17h00
  deadline.setHours(WORK_END_HOUR, 0, 0, 0);

  return deadline;
}

/**
 * Génère un numéro de facture unique
 * Format: FAC-YYYY-NNNNNN
 */
export function generateInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 1000000)
    .toString()
    .padStart(6, '0');
  return `FAC-${year}-${random}`;
}
