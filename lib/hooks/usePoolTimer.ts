/**
 * usePoolTimer Hook
 * 
 * Timer pour le pool diagnostic-réparation avec prompts automatiques
 */

import { useState, useEffect, useCallback, useRef } from 'react';

interface PoolTimerOptions {
  poolTotalMinutes: number;
  poolStartTime: Date | null;
  poolUsedMinutes?: number;
  poolPausedTime?: Date | null;
  onPrompt50?: () => void;
  onPrompt90?: () => void;
  onPrompt100?: () => void;
}

export function usePoolTimer({
  poolTotalMinutes,
  poolStartTime,
  poolUsedMinutes = 0,
  poolPausedTime,
  onPrompt50,
  onPrompt90,
  onPrompt100,
}: PoolTimerOptions) {
  const [elapsedMinutes, setElapsedMinutes] = useState(poolUsedMinutes);
  const [progress, setProgress] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(poolTotalMinutes);
  const [isPaused, setIsPaused] = useState(!!poolPausedTime);
  
  const promptsShownRef = useRef({
    '50%': false,
    '90%': false,
    '100%': false,
  });

  // Calculate elapsed time
  const calculateElapsed = useCallback(() => {
    if (!poolStartTime) return poolUsedMinutes;

    const now = isPaused && poolPausedTime ? poolPausedTime.getTime() : Date.now();
    const start = new Date(poolStartTime).getTime();
    const elapsedMs = now - start;
    const elapsedMin = elapsedMs / 1000 / 60;

    return Math.max(0, elapsedMin);
  }, [poolStartTime, poolUsedMinutes, isPaused, poolPausedTime]);

  // Update timer every second
  useEffect(() => {
    if (!poolStartTime || isPaused) return;

    const interval = setInterval(() => {
      const elapsed = calculateElapsed();
      setElapsedMinutes(elapsed);
      
      const prog = Math.min(100, (elapsed / poolTotalMinutes) * 100);
      setProgress(prog);
      
      const remaining = Math.max(0, poolTotalMinutes - elapsed);
      setTimeRemaining(remaining);

      // Trigger prompts
      if (prog >= 100 && !promptsShownRef.current['100%']) {
        promptsShownRef.current['100%'] = true;
        onPrompt100?.();
      } else if (prog >= 90 && !promptsShownRef.current['90%']) {
        promptsShownRef.current['90%'] = true;
        onPrompt90?.();
      } else if (prog >= 50 && !promptsShownRef.current['50%']) {
        promptsShownRef.current['50%'] = true;
        onPrompt50?.();
      }
    }, 1000); // Update every second

    return () => clearInterval(interval);
  }, [poolStartTime, isPaused, calculateElapsed, poolTotalMinutes, onPrompt50, onPrompt90, onPrompt100]);

  // Update pause state
  useEffect(() => {
    setIsPaused(!!poolPausedTime);
  }, [poolPausedTime]);

  // Format time as HH:MM:SS
  const formatTime = useCallback((minutes: number): string => {
    const totalSeconds = Math.floor(minutes * 60);
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  // Get current prompt to show
  const getCurrentPrompt = useCallback((): 'none' | '50%' | '90%' | '100%' => {
    if (progress >= 100) return '100%';
    if (progress >= 90) return '90%';
    if (progress >= 50) return '50%';
    return 'none';
  }, [progress]);

  // Check if time exceeded
  const isTimeExceeded = elapsedMinutes > poolTotalMinutes;

  return {
    // Time values
    elapsedMinutes,
    timeRemaining,
    progress,
    
    // Status
    isPaused,
    isTimeExceeded,
    
    // Formatting
    elapsedFormatted: formatTime(elapsedMinutes),
    remainingFormatted: formatTime(timeRemaining),
    
    // Prompts
    currentPrompt: getCurrentPrompt(),
  };
}
