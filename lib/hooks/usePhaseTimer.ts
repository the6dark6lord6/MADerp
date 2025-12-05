/**
 * usePhaseTimer Hook
 * 
 * Real-time timer for intervention phases
 * Updates every second
 */

'use client';

import { useState, useEffect } from 'react';
import {
  calculatePhaseProgress,
  isPhaseOverdue,
  getTimeRemaining,
  getTimeElapsed,
} from '@/lib/utils/phase-helpers';

interface PhaseTimerData {
  elapsedMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  percentage: number;
  isOverdue: boolean;
  isActive: boolean;
}

export function usePhaseTimer(
  startTime: Date | null | undefined,
  deadlineTime: Date | null | undefined
): PhaseTimerData {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update every second
  useEffect(() => {
    if (!startTime || !deadlineTime) return;

    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000); // Update every 1 second

    return () => clearInterval(interval);
  }, [startTime, deadlineTime]);

  // Calculate values
  if (!startTime || !deadlineTime) {
    return {
      elapsedMinutes: 0,
      totalMinutes: 0,
      remainingMinutes: 0,
      percentage: 0,
      isOverdue: false,
      isActive: false,
    };
  }

  const elapsed = getTimeElapsed(startTime, currentTime);
  const total = Math.floor((deadlineTime.getTime() - startTime.getTime()) / 1000 / 60);
  const remaining = getTimeRemaining(deadlineTime, currentTime);
  const percentage = calculatePhaseProgress(startTime, deadlineTime, currentTime);
  const overdue = isPhaseOverdue(deadlineTime, currentTime);

  return {
    elapsedMinutes: elapsed,
    totalMinutes: total,
    remainingMinutes: remaining,
    percentage,
    isOverdue: overdue,
    isActive: true,
  };
}
