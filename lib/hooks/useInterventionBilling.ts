/**
 * useInterventionBilling Hook
 * 
 * Récupère les détails complets d'une intervention pour facturation
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Incident } from '@/db/schema';
import type { InterventionContext } from '@/lib/services/intervention-state-machine';
import type { BillingTimeBreakdown, BillingKmBreakdown, InvoiceLineItem, InvoiceAdjustment, InvoiceTotals } from '@/lib/types/billing';

interface InterventionBillingData {
  incident: Incident;
  context: InterventionContext | null;
  tech: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  } | null;
  billing: {
    timeBreakdown: BillingTimeBreakdown;
    kmBreakdown: BillingKmBreakdown;
    lineItems: InvoiceLineItem[];
    adjustments: InvoiceAdjustment[];
    totals: InvoiceTotals;
  } | null;
  media: {
    photos: any[];
    videos: any[];
    audio: any[];
  };
  faultDetermination: any | null;
  invoice: any | null;
}

export function useInterventionBilling(incidentId: string | null) {
  const [data, setData] = useState<InterventionBillingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!incidentId) {
      setData(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/accounting/intervention/${incidentId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch intervention billing data');
      }

      const result = await response.json();
      setData(result);
    } catch (err: any) {
      console.error('Error fetching intervention billing:', err);
      setError(err.message || 'Failed to load data');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Actions
  const generateInvoice = useCallback(
    async (invoiceData: {
      lineItems: InvoiceLineItem[];
      adjustments?: InvoiceAdjustment[];
      notes?: string;
      discountPercent?: number;
      termsNet?: number;
      status: 'draft' | 'generated';
    }) => {
      if (!incidentId) {
        throw new Error('No incident ID');
      }

      const response = await fetch('/api/accounting/invoice/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentId,
          ...invoiceData,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create invoice');
      }

      const result = await response.json();
      
      // Refresh data
      await fetchData();
      
      return result;
    },
    [incidentId, fetchData]
  );

  const snooze = useCallback(
    async (snoozeData: {
      category: string;
      detail?: string;
      videoUrl?: string;
      snoozeHours: number;
      needsSupport: boolean;
      escalateTo?: 'dispatcher' | 'admin' | 'superadmin';
    }) => {
      if (!incidentId) {
        throw new Error('No incident ID');
      }

      const invoiceId = data?.invoice?.id || incidentId;

      const response = await fetch(`/api/accounting/invoice/${invoiceId}/snooze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snoozeData),
      });

      if (!response.ok) {
        throw new Error('Failed to snooze invoice');
      }

      const result = await response.json();
      
      // Refresh data
      await fetchData();
      
      return result;
    },
    [incidentId, data, fetchData]
  );

  const markPaid = useCallback(
    async (paymentData: {
      paidAt?: Date;
      paymentMethod: 'wire' | 'check' | 'card' | 'cash' | 'other';
      paymentReference?: string;
      notes?: string;
    }) => {
      if (!data?.invoice?.id) {
        throw new Error('No invoice to mark as paid');
      }

      const response = await fetch(`/api/accounting/invoice/${data.invoice.id}/mark-paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData),
      });

      if (!response.ok) {
        throw new Error('Failed to mark invoice as paid');
      }

      const result = await response.json();
      
      // Refresh data
      await fetchData();
      
      return result;
    },
    [data, fetchData]
  );

  const pushToQuickBooks = useCallback(
    async () => {
      if (!data?.invoice?.id) {
        throw new Error('No invoice to push');
      }

      const response = await fetch(`/api/accounting/invoice/${data.invoice.id}/push-to-quickbooks`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to push to QuickBooks');
      }

      const result = await response.json();
      
      // Refresh data
      await fetchData();
      
      return result;
    },
    [data, fetchData]
  );

  return {
    // Data
    data,
    
    // State
    loading,
    error,
    
    // Actions
    refresh: fetchData,
    generateInvoice,
    snooze,
    markPaid,
    pushToQuickBooks,
  };
}
