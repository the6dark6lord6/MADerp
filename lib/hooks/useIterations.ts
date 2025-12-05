/**
 * useIterations Hook
 * 
 * Gère les itérations diagnostic-réparation
 */

import { useState, useEffect, useCallback } from 'react';

interface Iteration {
  id: string;
  iterationNumber: number;
  hypothesis: string;
  mode: 'diagnostic' | 'repair';
  testOutcome: 'in_progress' | 'failed' | 'success';
  testDescription: string | null;
  durationMinutes: number | null;
  hypothesisVideoUrl: string | null;
  hypothesisPhotoUrls: string[];
  createdAt: string;
}

interface SubmitIterationParams {
  techId: string;
  iterationNumber: number;
  hypothesis: string;
  mode: 'diagnostic' | 'repair';
  hypothesisVideoUrl?: string;
  hypothesisPhotoUrls?: string[];
  testDescription?: string;
  testOutcome?: 'in_progress' | 'failed' | 'success';
  durationMinutes?: number;
  testNotes?: string;
}

export function useIterations(incidentId: string) {
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch iterations
  const fetchIterations = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/intervention/${incidentId}/iteration`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch iterations: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setIterations(result.iterations);
        setError(null);
      } else {
        throw new Error('Failed to fetch iterations');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  // Submit new iteration
  const submitIteration = useCallback(async (params: SubmitIterationParams) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/intervention/${incidentId}/iteration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          techId: params.techId,
          iterationNumber: params.iterationNumber,
          hypothesis: params.hypothesis,
          mode: params.mode,
          hypothesisVideoUrl: params.hypothesisVideoUrl || null,
          hypothesisPhotoUrls: params.hypothesisPhotoUrls || [],
          testDescription: params.testDescription || null,
          testOutcome: params.testOutcome || 'in_progress',
          durationMinutes: params.durationMinutes || null,
          testNotes: params.testNotes || null,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to submit iteration');
      }

      // Refresh iterations list
      await fetchIterations();

      return { success: true, iteration: result.iteration };
    } catch (err: any) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [incidentId, fetchIterations]);

  // Auto-fetch on mount
  useEffect(() => {
    fetchIterations();
  }, [fetchIterations]);

  // Get latest iteration
  const latestIteration = iterations.length > 0 
    ? iterations[iterations.length - 1]
    : null;

  // Get next iteration number
  const nextIterationNumber = iterations.length > 0
    ? Math.max(...iterations.map(i => i.iterationNumber)) + 1
    : 1;

  // Count by outcome
  const outcomeCount = {
    success: iterations.filter(i => i.testOutcome === 'success').length,
    failed: iterations.filter(i => i.testOutcome === 'failed').length,
    inProgress: iterations.filter(i => i.testOutcome === 'in_progress').length,
  };

  // Total duration
  const totalDuration = iterations.reduce(
    (sum, i) => sum + (i.durationMinutes || 0),
    0
  );

  return {
    // Data
    iterations,
    latestIteration,
    nextIterationNumber,
    
    // Stats
    count: iterations.length,
    outcomeCount,
    totalDuration,
    
    // Meta
    loading,
    error,
    
    // Actions
    submitIteration,
    refresh: fetchIterations,
  };
}
