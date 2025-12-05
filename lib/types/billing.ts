/**
 * Billing Types
 * 
 * Types pour le système de facturation
 */

export interface InvoiceLineItem {
  id: string;
  type: 'labor' | 'travel' | 'parts' | 'materials' | 'custom';
  description: string;
  quantity: number;
  unitPriceCents: number; // Prix unitaire en cents
  totalCents: number; // Total ligne en cents
  taxable: boolean;
  metadata?: {
    phaseBreakdown?: {
      assessment?: number;
      diagnostic?: number;
      repair?: number;
      finalization?: number;
    };
    gpsDistance?: number;
    partNumber?: string;
    [key: string]: any;
  };
}

export interface InvoiceAdjustment {
  id: string;
  type: 'credit' | 'debit' | 'discount';
  reason: string;
  amountCents: number; // Toujours positif, type indique si + ou -
  faultParty?: 'mad' | 'tech' | 'client';
  faultScenario?: string;
  evidenceUrls?: string[]; // Vidéos/photos justification
  metadata?: {
    originalTimeMinutes?: number;
    adjustedTimeMinutes?: number;
    [key: string]: any;
  };
}

export interface InvoiceTotals {
  subtotalCents: number;
  tpsCents: number; // 5%
  tvqCents: number; // 9.975%
  totalCents: number;
  discountCents?: number;
}

export interface BillingTimeBreakdown {
  assessmentMinutes: number;
  diagnosticMinutes: number;
  repairMinutes: number;
  finalizationMinutes: number;
  totalBillableMinutes: number;
  totalNonBillableMinutes: number; // Travel
  travelToSiteMinutes: number;
  travelToBaseMinutes: number;
}

export interface BillingKmBreakdown {
  travelToSiteKm: number;
  travelToBaseKm: number;
  totalKm: number;
}

export interface BillingRates {
  laborRatePerHour: number; // En cents (ex: 9500 = $95/h)
  kmRate: number; // En cents (ex: 150 = $1.50/km)
  tpsPercent: number; // 5
  tvqPercent: number; // 9.975
}

export const DEFAULT_BILLING_RATES: BillingRates = {
  laborRatePerHour: 13500, // $135/h
  kmRate: 150, // $1.50/km
  tpsPercent: 5,
  tvqPercent: 9.975,
};

export interface SnoozeReason {
  category: 'awaiting_client' | 'missing_info' | 'complex' | 'approval' | 'technical' | 'other';
  detail?: string;
  videoUrl?: string;
  snoozeHours: number; // 2, 4, 8, 24, 48
  needsSupport: boolean;
  escalateTo?: 'dispatcher' | 'admin' | 'superadmin';
}

export interface BillingQueueItem {
  incidentId: string;
  invoiceId?: string;
  clientCompany: string;
  problemNature: string;
  techName: string;
  techId: string;
  completedAt: Date;
  
  // Responsibility chain
  stage: string; // 2025-11-20: Pour filtrer Facturation vs Recevables
  receivedAt: Date;
  originalDeadline: Date;
  currentDeadline: Date; // Peut être différent si snoozed
  timeRemainingMinutes: number;
  isOverdue: boolean;
  isSnoozed: boolean;
  snoozeReason?: string;
  
  // Billing preview
  estimatedTotalCents: number;
  billableMinutes: number;
  billableKm: number;
  hasFaultDetermination: boolean;
  faultParty?: 'mad' | 'tech' | 'client' | 'split';
  
  // Quick status
  canGenerate: boolean;
  canSend: boolean; // Via QuickBooks
  urgencyLevel: 'critical' | 'urgent' | 'normal';
  
  // Dev/Test flag (2025-11-20)
  isTestData?: boolean; // True si incident de test (visible seulement en DevMode)
}
