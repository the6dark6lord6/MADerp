/**
 * useBillingQueue Hook
 * 
 * Gère la queue des interventions en attente de facturation
 * Polling automatique pour updates temps réel
 */

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { BillingQueueItem } from '@/lib/types/billing';

interface UseBillingQueueOptions {
  branchId?: string;
  status?: 'pending' | 'overdue' | 'all';
  sortBy?: 'urgency' | 'value' | 'date';
  pollInterval?: number; // Default: 60000 (1 minute)
  showTestData?: boolean; // 2025-11-20: Afficher incidents avec isTestData=true
}

interface BillingQueueMetrics {
  total: number;
  overdue: number;
  urgent: number;
  estimatedRevenueCents: number;
}

export function useBillingQueue({
  branchId,
  status = 'all',
  sortBy = 'urgency',
  pollInterval = 60000,
  showTestData = false,
}: UseBillingQueueOptions = {}) {
  const [items, setItems] = useState<BillingQueueItem[]>([]);
  const [metrics, setMetrics] = useState<BillingQueueMetrics>({
    total: 0,
    overdue: 0,
    urgent: 0,
    estimatedRevenueCents: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch queue data
  const fetchQueue = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (branchId) params.append('branchId', branchId);
      if (status) params.append('status', status);
      if (sortBy) params.append('sortBy', sortBy);
      if (showTestData) params.append('showTestData', 'true'); // 2025-11-20: Flag test data

      const url = `/api/accounting/queue?${params.toString()}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Failed to fetch billing queue');
      }

      const data = await response.json();
      setItems(data.items || []);
      setMetrics(data.metrics || {
        total: 0,
        overdue: 0,
        urgent: 0,
        estimatedRevenueCents: 0,
      });
    } catch (err: any) {
      console.error('Error fetching billing queue:', err);
      setError(err.message || 'Failed to load queue');
    } finally {
      setLoading(false);
    }
  }, [branchId, status, sortBy, showTestData]); // 2025-11-20: Ajouter showTestData aux deps

  // Initial fetch
  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // Polling pour updates temps réel
  useEffect(() => {
    if (!pollInterval) return;

    const interval = setInterval(() => {
      fetchQueue();
    }, pollInterval);

    return () => clearInterval(interval);
  }, [fetchQueue, pollInterval]);

  // Helpers
  const getItemById = useCallback(
    (id: string) => items.find((item) => item.incidentId === id),
    [items]
  );

  const overdueItems = useMemo(
    () => items.filter((item) => item.isOverdue),
    [items]
  );

  const urgentItems = useMemo(
    () => items.filter((item) => item.urgencyLevel === 'urgent'),
    [items]
  );

  const snoozedItems = useMemo(
    () => items.filter((item) => item.isSnoozed),
    [items]
  );

  return {
    // Data
    items,
    metrics,
    
    // Filtered views
    overdueItems,
    urgentItems,
    snoozedItems,
    
    // Helpers
    getItemById,
    
    // Actions
    refresh: fetchQueue,
    
    // State
    loading,
    error,
  };
}
