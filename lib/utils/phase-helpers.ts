/**
 * Phase Helper Functions
 * 
 * Utilities pour travailler avec les phases d'intervention
 */

import { InterventionState } from '@/lib/services/intervention-state-machine';

/**
 * Get human-readable label for phase
 */
export function getPhaseLabel(state: InterventionState): string {
  const labels: Record<InterventionState, string> = {
    PENDING_ACCEPTANCE: 'Acceptation',
    PREPARATION: 'Préparation',
    TRAVELING_TO_SITE: 'Déplacement',
    ASSESSING: 'Prise en charge',
    DIAGNOSING: 'Diagnostic',
    REPAIRING: 'Réparation',
    FINALIZING: 'Finalisation',
    TRAVELING_TO_BASE: 'Retour',
    COMPLETED: 'Terminé',
  };
  return labels[state];
}

/**
 * Get phase icon
 */
export function getPhaseIcon(state: InterventionState): string {
  const icons: Record<InterventionState, string> = {
    PENDING_ACCEPTANCE: '📋',
    PREPARATION: '🎒',
    TRAVELING_TO_SITE: '🚗',
    ASSESSING: '📍',
    DIAGNOSING: '🔍',
    REPAIRING: '🔧',
    FINALIZING: '📝',
    TRAVELING_TO_BASE: '🏠',
    COMPLETED: '✅',
  };
  return icons[state];
}

/**
 * Get all completed states based on current state
 */
export function getCompletedStates(currentState: InterventionState): InterventionState[] {
  const stateOrder: InterventionState[] = [
    'PENDING_ACCEPTANCE',
    'PREPARATION',
    'TRAVELING_TO_SITE',
    'ASSESSING',
    'DIAGNOSING',
    'REPAIRING',
    'FINALIZING',
    'TRAVELING_TO_BASE',
    'COMPLETED',
  ];
  
  const currentIndex = stateOrder.indexOf(currentState);
  if (currentIndex === -1) return [];
  
  return stateOrder.slice(0, currentIndex);
}

/**
 * Map state machine state to incident status
 */
export type IncidentStatus = 'created' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export function mapStateToStatus(state: InterventionState): IncidentStatus {
  const mapping: Record<InterventionState, IncidentStatus> = {
    PENDING_ACCEPTANCE: 'created',
    PREPARATION: 'assigned',
    TRAVELING_TO_SITE: 'assigned',
    ASSESSING: 'in_progress',
    DIAGNOSING: 'in_progress',
    REPAIRING: 'in_progress',
    FINALIZING: 'in_progress',
    TRAVELING_TO_BASE: 'in_progress',
    COMPLETED: 'completed',
  };
  return mapping[state] || 'created';
}

/**
 * Calculate phase progress (can exceed 100% for overtime)
 */
export function calculatePhaseProgress(
  startTime: Date | null | undefined,
  deadlineTime: Date | null | undefined,
  currentTime: Date = new Date()
): number {
  if (!startTime || !deadlineTime) return 0;
  
  const start = startTime.getTime();
  const deadline = deadlineTime.getTime();
  const now = currentTime.getTime();
  
  const elapsed = now - start;
  const total = deadline - start;
  
  if (total <= 0) return 100;
  
  const percentage = (elapsed / total) * 100;
  return Math.max(0, percentage); // ✅ Allow > 100% for overtime tracking
}

/**
 * Check if phase is overdue
 */
export function isPhaseOverdue(
  deadlineTime: Date | null | undefined,
  currentTime: Date = new Date()
): boolean {
  if (!deadlineTime) return false;
  return currentTime.getTime() > deadlineTime.getTime();
}

/**
 * Get time remaining in phase (minutes, negative if overdue)
 */
export function getTimeRemaining(
  deadlineTime: Date | null | undefined,
  currentTime: Date = new Date()
): number {
  if (!deadlineTime) return 0;
  
  const remaining = deadlineTime.getTime() - currentTime.getTime();
  return Math.floor(remaining / 1000 / 60); // ✅ Allow negative for overtime
}

/**
 * Get time elapsed in phase (minutes)
 */
export function getTimeElapsed(
  startTime: Date | null | undefined,
  currentTime: Date = new Date()
): number {
  if (!startTime) return 0;
  
  const elapsed = currentTime.getTime() - startTime.getTime();
  return Math.max(0, Math.floor(elapsed / 1000 / 60));
}

/**
 * Check if travel is short (<30km) - no 50%/90% modals
 */
export function isShortTravel(distanceKm: number | null | undefined): boolean {
  if (!distanceKm) return true; // Assume short if unknown
  return distanceKm < 30;
}

/**
 * Get progress color based on percentage
 */
export function getProgressColor(percentage: number): 'green' | 'yellow' | 'orange' | 'red' {
  if (percentage >= 100) return 'red';
  if (percentage >= 90) return 'orange';
  if (percentage >= 50) return 'yellow';
  return 'green';
}

/**
 * Get progress color classes (Tailwind)
 */
export function getProgressColorClasses(percentage: number): {
  bg: string;
  text: string;
  border: string;
} {
  const color = getProgressColor(percentage);
  
  const classes = {
    green: {
      bg: 'bg-green-500',
      text: 'text-green-700',
      border: 'border-green-500',
    },
    yellow: {
      bg: 'bg-yellow-500',
      text: 'text-yellow-700',
      border: 'border-yellow-500',
    },
    orange: {
      bg: 'bg-orange-500',
      text: 'text-orange-700',
      border: 'border-orange-500',
    },
    red: {
      bg: 'bg-red-500',
      text: 'text-red-700',
      border: 'border-red-500',
    },
  };
  
  return classes[color];
}

/**
 * Convert string date to Date object (handles JSON serialization)
 */
function toDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'string') return new Date(value);
  return null;
}

/**
 * Get active timer for current state
 */
export function getActiveTimer(
  state: InterventionState,
  context: any
): { startTime: Date | null; deadlineTime: Date | null; phaseName: string } | null {
  switch (state) {
    case 'PENDING_ACCEPTANCE':
      return {
        startTime: toDate(context?.acceptanceStartTime),
        deadlineTime: toDate(context?.acceptanceDeadline),
        phaseName: 'Acceptation',
      };
    
    case 'PREPARATION':
      return {
        startTime: toDate(context?.preparationStartTime),
        deadlineTime: toDate(context?.preparationDeadline),
        phaseName: 'Préparation',
      };
    
    case 'TRAVELING_TO_SITE':
      return {
        startTime: toDate(context?.travelForthStartTime),
        deadlineTime: toDate(context?.travelForthDeadline),
        phaseName: 'Déplacement',
      };
    
    case 'ASSESSING':
      return {
        startTime: toDate(context?.assessmentStartTime),
        deadlineTime: toDate(context?.assessmentDeadline),
        phaseName: 'Prise en charge',
      };
    
    case 'DIAGNOSING':
      return {
        startTime: toDate(context?.diagnosticStartTime),
        deadlineTime: toDate(context?.diagnosticDeadline),
        phaseName: 'Diagnostic',
      };
    
    case 'REPAIRING':
      return {
        startTime: toDate(context?.repairStartTime),
        deadlineTime: toDate(context?.repairDeadline),
        phaseName: 'Réparation',
      };
    
    case 'FINALIZING':
      return {
        startTime: toDate(context?.finalizationStartTime),
        deadlineTime: toDate(context?.finalizationDeadline),
        phaseName: 'Finalisation',
      };
    
    case 'TRAVELING_TO_BASE':
      return {
        startTime: toDate(context?.travelBackStartTime),
        deadlineTime: toDate(context?.travelBackDeadline),
        phaseName: 'Retour',
      };
    
    case 'COMPLETED':
      return null; // No active timer
    
    default:
      return null;
  }
}
