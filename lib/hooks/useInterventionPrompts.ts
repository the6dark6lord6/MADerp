/**
 * useInterventionPrompts Hook
 * 
 * Orchestre les prompts contextuels automatiques basés sur:
 * - GPS geofencing (arrivée/départ)
 * - Timer pool (50%, 90%, 100%)
 * - État intervention
 */

import { useEffect, useRef, useCallback, useMemo } from 'react';
import { useModal, type ModalType } from '@/lib/contexts/ModalContext';

interface InterventionPromptsOptions {
  // State
  state: string;
  
  // GPS & Geofencing
  position: { lat: number; lng: number } | null;
  isInZone?: boolean;
  
  // Pool timer
  poolProgress: number; // 0-100
  poolElapsedMinutes: number;
  poolRemainingMinutes: number;
  
  // Deliverables
  hasRequiredDeliverables: boolean;
  missingDeliverables?: string[];
  
  // Iterations
  iterationCount: number;
  
  // Callbacks
  onPoolPrompt?: (progress: 50 | 90 | 100) => void;
  onArrivalPrompt?: () => void;
  onExitWarning?: () => void;
}

export function useInterventionPrompts({
  state,
  position,
  isInZone,
  poolProgress,
  poolElapsedMinutes,
  poolRemainingMinutes,
  hasRequiredDeliverables,
  missingDeliverables = [],
  iterationCount,
  onPoolPrompt,
  onArrivalPrompt,
  onExitWarning,
}: InterventionPromptsOptions) {
  const { openModal, isModalOpen } = useModal();
  const isArrivalState = (value?: string) =>
    value === 'TRAVELING_TO_SITE';
  const isPoolPhaseState = (value?: string) =>
    value === 'DIAGNOSING' || value === 'REPAIRING';
  
  // Priorité : ne pas interrompre les modals critiques (photos/vidéo/délivrables)
  const priorityModals: ModalType[] = useMemo(
    () => ['repair', 'arrival', 'finalization', 'readiness'],
    []
  );
  const priorityFlagRef = useRef(false);
  // Keep priority check stable; do not alter deps length in effects
  useEffect(() => {
    priorityFlagRef.current = priorityModals.some((type) => isModalOpen(type));
  }, [isModalOpen]);
  
  // Track which prompts have been shown
  const promptsShownRef = useRef({
    arrival: false,
    pool50: false,
    pool90: false,
    pool100: false,
    exitWarning: false,
  });

  // Track previous zone state for edge detection
  const prevInZoneRef = useRef(isInZone);
  const prevStateRef = useRef(state);

  // Reset prompts when state changes significantly
  useEffect(() => {
    if (prevStateRef.current !== state) {
      // Reset pool prompts when entering new state
      if (isPoolPhaseState(state)) {
        promptsShownRef.current.pool50 = false;
        promptsShownRef.current.pool90 = false;
        promptsShownRef.current.pool100 = false;
      }
      
      prevStateRef.current = state;
    }
  }, [state]);

  // 1. ARRIVAL PROMPT (Geofence Enter)
  useEffect(() => {
    // Detect transition from outside → inside zone
    const justEntered = !prevInZoneRef.current && isInZone;
    
    if (justEntered && isArrivalState(state) && !promptsShownRef.current.arrival) {
      promptsShownRef.current.arrival = true;
      
      // Open arrival modal
      openModal('arrival');
      onArrivalPrompt?.();
      
      console.info('🚀 PROMPT: Arrival - Geofence entered');
    }
    
    prevInZoneRef.current = isInZone;
  }, [isInZone, state, openModal, onArrivalPrompt]);

  // 2. POOL PROGRESS PROMPTS (50%, 90%, 100%)
  useEffect(() => {
    if (!isPoolPhaseState(state)) return;

    // 50% prompt
    if (poolProgress >= 50 && poolProgress < 90 && !promptsShownRef.current.pool50) {
      if (!isModalOpen() && !priorityFlagRef.current) {
        promptsShownRef.current.pool50 = true;
        openModal('pool-50', {
          progress: 50,
          elapsed: poolElapsedMinutes,
          remaining: poolRemainingMinutes,
          iterationCount,
        });
        onPoolPrompt?.(50);
        console.info('🚀 PROMPT: Pool 50% - Mid-progress check');
      } else {
        console.info('ℹ️ Pool 50% prompt deferred (modal prioritaire ouvert)');
      }
    }

    // 90% prompt
    if (poolProgress >= 90 && poolProgress < 100 && !promptsShownRef.current.pool90) {
      if (!isModalOpen() && !priorityFlagRef.current) {
        promptsShownRef.current.pool90 = true;
        openModal('pool-90', {
          progress: 90,
          elapsed: poolElapsedMinutes,
          remaining: poolRemainingMinutes,
          iterationCount,
        });
        onPoolPrompt?.(90);
        console.info('🚀 PROMPT: Pool 90% - Time warning');
      } else {
        console.info('ℹ️ Pool 90% prompt deferred (modal prioritaire ouvert)');
      }
    }

    // 100% prompt
    if (poolProgress >= 100 && !promptsShownRef.current.pool100) {
      if (!isModalOpen() && !priorityFlagRef.current) {
        promptsShownRef.current.pool100 = true;
        openModal('pool-100', {
          progress: 100,
          elapsed: poolElapsedMinutes,
          remaining: poolRemainingMinutes,
          iterationCount,
        });
        onPoolPrompt?.(100);
        console.info('🚨 PROMPT: Pool 100% - Time exceeded, escalation required');
      } else {
        console.info('ℹ️ Pool 100% prompt deferred (modal prioritaire ouvert)');
      }
    }
  }, [
    state,
    poolProgress,
    poolElapsedMinutes,
    poolRemainingMinutes,
    iterationCount,
    openModal,
    isModalOpen,
    onPoolPrompt,
  ]);

  // 3. EXIT WARNING (Geofence Exit without deliverables)
  useEffect(() => {
    // Detect transition from inside → outside zone
    const justExited = prevInZoneRef.current && !isInZone;
    
    if (justExited && !hasRequiredDeliverables && !promptsShownRef.current.exitWarning) {
      // Only warn once per intervention
      promptsShownRef.current.exitWarning = true;
      
      openModal('exit-warning', {
        missingDeliverables,
      });
      onExitWarning?.();
      
      console.info('⚠️ PROMPT: Exit warning - Missing deliverables');
    }
  }, [isInZone, hasRequiredDeliverables, missingDeliverables, openModal, onExitWarning]);

  // Manual trigger functions (for testing or forced prompts)
  const triggerArrivalPrompt = useCallback(() => {
    openModal('arrival');
  }, [openModal]);

  const triggerPoolPrompt = useCallback((progress: 50 | 90 | 100) => {
    openModal(`pool-${progress}` as any, {
      progress,
      elapsed: poolElapsedMinutes,
      remaining: poolRemainingMinutes,
      iterationCount,
    });
  }, [openModal, poolElapsedMinutes, poolRemainingMinutes, iterationCount]);

  const triggerExitWarning = useCallback(() => {
    openModal('exit-warning', {
      missingDeliverables,
    });
  }, [openModal, missingDeliverables]);

  return {
    // Manual triggers (for testing/debugging)
    triggerArrivalPrompt,
    triggerPoolPrompt,
    triggerExitWarning,
    
    // State
    promptsShown: { ...promptsShownRef.current },
  };
}
