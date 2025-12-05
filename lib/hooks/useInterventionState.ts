/**
 * useInterventionState Hook
 * 
 * Gère l'état de l'intervention et les transitions state machine
 */

import { useState, useEffect, useCallback } from 'react';
import type { InterventionState, StateTransition } from '@/lib/services/intervention-state-machine';

interface InterventionStateData {
  state: InterventionState;
  context: any;
  poolProgress: number;
  currentPrompt: 'none' | '50%' | '90%' | '100%';
  timeRemaining: {
    arrival: number | null;
    pool: number | null;
  };
}

export function useInterventionState(incidentId: string) {
  const [data, setData] = useState<InterventionStateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastWarnings, setLastWarnings] = useState<string[]>([]);

  // Fetch current state
  const fetchState = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/intervention/${incidentId}/state`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch state: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setData({
          state: result.state,
          context: result.context,
          poolProgress: result.poolProgress,
          currentPrompt: result.currentPrompt,
          timeRemaining: result.timeRemaining,
        });
        setError(null);
      } else {
        throw new Error('Failed to fetch state');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  // Execute transition
  const executeTransition = useCallback(async (
    transition: StateTransition,
    payload?: any,
    userId?: string
  ) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/intervention/${incidentId}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transition, payload, userId }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Transition failed');
      }

      // Update local state
      await fetchState();

      if (Array.isArray(result.warnings)) {
        setLastWarnings(result.warnings);
      } else {
        setLastWarnings([]);
      }

      return { success: true, warnings: result.warnings };
    } catch (err: any) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [incidentId, fetchState]);

  // Auto-refresh state every 30 seconds
  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 30000); // 30s
    return () => clearInterval(interval);
  }, [fetchState]);

  return {
    // State
    state: data?.state,
    context: data?.context,
    poolProgress: data?.poolProgress,
    currentPrompt: data?.currentPrompt,
    timeRemaining: data?.timeRemaining,
    warnings: lastWarnings,
    
    // Meta
    loading,
    error,
    
    // Actions
    executeTransition,
    refresh: fetchState,
  };
}
