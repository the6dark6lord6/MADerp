/**
 * useTechInterventions Hook
 * 
 * Récupère les interventions du tech avec filtrage actives/archivées
 * 
 * ACTIVE = En cours (assigned, in_progress)
 * ARCHIVED = Terminées et transférées à la comptabilité
 */

'use client';

import { useState, useEffect, useCallback } from 'react';

export interface TechIntervention {
  id: string;
  status: string;
  isActive: boolean;
  isArchived: boolean;
  transferredToBilling: boolean;
  
  clientCompany: string;
  problemNature: string;
  locationAddress: string;
  
  createdAt: Date | null;
  completedAt: Date | null;
  
  responsibilityStage: string | null;
  responsibilityHolder: string | null;
  
  stateContext: any;
}

interface UseTechInterventionsOptions {
  status?: 'active' | 'archived' | 'all';
  limit?: number;
  refreshInterval?: number; // milliseconds
}

export function useTechInterventions({
  status = 'active',
  limit = 50,
  refreshInterval = 30000, // 30s par défaut
}: UseTechInterventionsOptions = {}) {
  const [interventions, setInterventions] = useState<TechIntervention[]>([]);
  const [meta, setMeta] = useState({
    techId: null,
    statusFilter: status,
    total: 0,
    activeCount: 0,
    archivedCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const url = `/api/tech/interventions?status=${status}&limit=${limit}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch: ${response.status}`);
      }
      
      const data = await response.json();
      setInterventions(data.interventions || []);
      setMeta(data.meta || {
        techId: null,
        statusFilter: status,
        total: 0,
        activeCount: 0,
        archivedCount: 0,
      });
      setIsError(false);
      setError(null);
    } catch (err) {
      console.error('Error fetching interventions:', err);
      setIsError(true);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [status, limit]);

  // Initial fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh
  useEffect(() => {
    if (refreshInterval && refreshInterval > 0) {
      const interval = setInterval(fetchData, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, refreshInterval]);

  // Refresh on window focus
  useEffect(() => {
    const handleFocus = () => {
      if (!document.hidden) {
        fetchData();
      }
    };
    
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [fetchData]);

  // Fonction pour refresh manuel
  const refresh = useCallback(() => {
    setIsLoading(true);
    fetchData();
  }, [fetchData]);

  return {
    interventions,
    meta,
    isLoading,
    isError,
    refresh,
    error,
  };
}

/**
 * Hook spécialisé pour les interventions actives seulement
 */
export function useActiveInterventions() {
  return useTechInterventions({ status: 'active', refreshInterval: 10000 });
}

/**
 * Hook spécialisé pour les interventions archivées
 */
export function useArchivedInterventions() {
  return useTechInterventions({ status: 'archived', refreshInterval: 60000 });
}
