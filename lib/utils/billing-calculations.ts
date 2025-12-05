/**
 * Billing Calculations (Client-Safe)
 * 
 * Fonctions de calcul pures sans dépendance DB
 * Utilisables côté client dans hooks/components
 */

import type { InvoiceLineItem, InvoiceAdjustment, InvoiceTotals, BillingRates } from '@/lib/types/billing';
import { DEFAULT_BILLING_RATES } from '@/lib/types/billing';

/**
 * Calcule le total de la facture avec taxes
 * Pure function - pas de DB, utilisable client-side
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
 * Format currency from cents
 */
export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency: 'CAD',
  }).format(cents / 100);
}

/**
 * Format duration from minutes
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
  }
  return `${mins} min`;
}

// Re-export for convenience
export { DEFAULT_BILLING_RATES };
