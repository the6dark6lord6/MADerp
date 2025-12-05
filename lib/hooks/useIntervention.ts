/**
 * useIntervention Hook (Composite)
 * 
 * Combine tous les hooks pour une intervention complète
 * Hook "all-in-one" pour simplifier l'usage dans les composants
 */

import { useInterventionState } from './useInterventionState';
import { useGPSTracking } from './useGPSTracking';
import { usePoolTimer } from './usePoolTimer';
import { useIterations } from './useIterations';
import type { InterventionState } from '@/lib/services/intervention-state-machine';

interface UseInterventionOptions {
  incidentId: string;
  techId: string;
  enableGPSTracking?: boolean;
  gpsTrackingInterval?: number;
  targetPosition?: { lat: number; lng: number } | null;
}

export function useIntervention({
  incidentId,
  techId,
  enableGPSTracking = true, // Réactivé avec heartbeat 2 minutes
  gpsTrackingInterval = 120000, // 2 minutes au lieu de 30s
  targetPosition = null,
}: UseInterventionOptions) {
  // State machine
  const {
    state,
    context,
    poolProgress,
    currentPrompt,
    timeRemaining,
    loading: stateLoading,
    error: stateError,
    warnings: stateWarnings,
    executeTransition,
    refresh: refreshState,
  } = useInterventionState(incidentId);

  // GPS tracking
  // 2025-11-20: Seulement activer si tech assigné et intervention active
  // States valides pour GPS: PREPARATION, TRAVELING_TO_SITE, ASSESSING, DIAGNOSING, REPAIRING, FINALIZING, TRAVELING_TO_BASE
  const gpsEnabledStates: InterventionState[] = [
    'PREPARATION',
    'TRAVELING_TO_SITE', 
    'ASSESSING',
    'DIAGNOSING',
    'REPAIRING',
    'FINALIZING',
    'TRAVELING_TO_BASE'
  ];
  const shouldEnableGPS = !!(enableGPSTracking && state && gpsEnabledStates.includes(state));
  
  const {
    position,
    error: gpsError,
    tracking,
    distanceToTarget,
    etaMinutes,
    lastHeartbeatAt,
    driftAlert,
    startTracking,
    stopTracking,
    trackAndSend,
  } = useGPSTracking({
    incidentId,
    techId,
    enabled: shouldEnableGPS,
    interval: gpsTrackingInterval,
    targetPosition,
  });

  // Pool timer (active pendant diagnostic/réparation)
  const poolTimer = usePoolTimer({
    poolTotalMinutes: context?.poolTotalMinutes || 0,
    poolStartTime: context?.poolStartTime ? new Date(context.poolStartTime) : null,
    poolUsedMinutes: context?.poolUsedMinutes || 0,
    poolPausedTime: context?.poolPausedTime ? new Date(context.poolPausedTime) : null,
  });

  // Iterations
  const {
    iterations,
    latestIteration,
    nextIterationNumber,
    count: iterationCount,
    outcomeCount,
    totalDuration: iterationsTotalDuration,
    loading: iterationsLoading,
    error: iterationsError,
    submitIteration,
    refresh: refreshIterations,
  } = useIterations(incidentId);

  // Combined loading state
  const loading = stateLoading || iterationsLoading;

  // Combined error state
  const error = stateError || gpsError || iterationsError;

  // Helper: Is intervention active?
  const ACTIVE_STATES: InterventionState[] = [
    'PREPARATION',
    'TRAVELING_TO_SITE',
    'ASSESSING',
    'DIAGNOSING',
    'REPAIRING',
    'FINALIZING',
    'TRAVELING_TO_BASE',
  ];
  const POOL_STATES: InterventionState[] = ['DIAGNOSING', 'REPAIRING'];

  const isActive = state ? ACTIVE_STATES.includes(state) : false;
  const allProblemsResolved =
    Array.isArray((context as any)?.problems) &&
    (context as any).problems.length > 0 &&
    (context as any).problems.every((p: any) => p.resolved);

  // Helper: Can start pool?
  const depositBlocked = context?.depositRequired && context.depositStatus !== 'received';
  const canStartPool =
    state === 'ASSESSING' && context?.deliverablesSubmitted?.assessment && !depositBlocked;

  // Helper: Can finalize?
  const canFinalize =
    (state ? POOL_STATES.includes(state) : false) &&
    (allProblemsResolved || context?.deliverablesSubmitted?.poolVideo);

  // Helper: Can complete?
  const canComplete =
    state === 'FINALIZING' && context?.deliverablesSubmitted?.finalization;

  // Combined refresh function
  const refresh = async () => {
    await Promise.all([
      refreshState(),
      refreshIterations(),
    ]);
  };

  // Wrapper pour executeTransition avec auto-refresh
  const executeTransitionWithRefresh = async (
    transition: any,
    payload?: any,
    userId?: string
  ) => {
    const result = await executeTransition(transition, payload, userId);
    // Auto-refresh après transition
    await refresh();
    return result;
  };

  return {
    // Core state
    state,
    context,
    isActive,
    
    // State machine
    executeTransition: executeTransitionWithRefresh, // Wrapper avec auto-refresh
    refresh, // Fonction refresh combinée
    refreshState,
    
    // GPS
    position,
    tracking,
    startTracking,
    stopTracking,
    trackAndSend,
    distanceToTarget,
    etaMinutes,
    lastHeartbeatAt,
    driftAlert,
    
    // Pool timer
    poolTimer,
    
    // Iterations
    iterations,
    latestIteration,
    nextIterationNumber,
    iterationCount,
    outcomeCount,
    iterationsTotalDuration,
    submitIteration,
    refreshIterations,
    
    // Helpers
    canStartPool,
    canFinalize,
    canComplete,
    
    // Meta
    loading,
    error,
    warnings: stateWarnings,
  };
}
