/**
 * InterventionBreadcrumb Component
 * 
 * Visual breadcrumb showing intervention phases with progress
 */

'use client';

import { InterventionState } from '@/lib/services/intervention-state-machine';
import { getPhaseLabel, getPhaseIcon } from '@/lib/utils/phase-helpers';

interface BreadcrumbProblemMeta {
  totalProblems: number;
  resolvedProblems: number;
  currentProblemNumber: number;
  currentCycleNumber: number;
}

interface InterventionBreadcrumbProps {
  currentState: InterventionState;
  completedStates: InterventionState[];
  overduePhase?: boolean;
  onSelectPhase?: (phase: InterventionState) => void;
  problemMeta?: BreadcrumbProblemMeta;
}

const ALL_PHASES: InterventionState[] = [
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

export function InterventionBreadcrumb({
  currentState,
  completedStates,
  overduePhase = false,
  onSelectPhase,
  problemMeta,
}: InterventionBreadcrumbProps) {
  const currentIndex = ALL_PHASES.indexOf(currentState);
  const effectiveIndex = currentIndex === -1 ? 0 : currentIndex;
  const hasProblemMeta = problemMeta && problemMeta.totalProblems > 0;
  const problemDetails = hasProblemMeta
    ? `Bris ${problemMeta!.currentProblemNumber}/${problemMeta!.totalProblems} - Tentative ${problemMeta!.currentCycleNumber}`
    : null;

  return (
    <div className="bg-white border-b border-slate-200">
      {/* Desktop Layout */}
      <div className="hidden md:flex items-center gap-2 px-4 py-3 overflow-x-auto">
        {ALL_PHASES.map((phase, index) => {
          const isCompleted = completedStates.includes(phase);
          const isActive = phase === currentState;
          const isPending = !isCompleted && !isActive;

          return (
            <div key={phase} className="flex items-center gap-2">
              {/* Phase */}
              <button
                type="button"
                onClick={() => {
                  if (onSelectPhase && index <= effectiveIndex) {
                    onSelectPhase(phase);
                  }
                }}
                disabled={!onSelectPhase || index > effectiveIndex}
                className={`
                  flex items-center gap-2 px-3 py-2 rounded-lg transition-all
                  ${isCompleted ? 'bg-green-50 text-green-700 border border-green-200' : ''}
                  ${isActive && !overduePhase ? 'bg-blue-50 text-blue-700 ring-2 ring-blue-500' : ''}
                  ${isActive && overduePhase ? 'bg-red-50 text-red-700 ring-2 ring-red-500' : ''}
                  ${isPending ? 'bg-slate-50 text-slate-400' : ''}
                  ${onSelectPhase && index <= effectiveIndex ? 'hover:border-blue-200' : 'cursor-not-allowed'}
                `}
              >
                {/* Icon */}
                <span className="text-lg flex-shrink-0">
                  {isCompleted && '✓'}
                  {isActive && !overduePhase && '●'}
                  {isActive && overduePhase && '⚠️'}
                  {isPending && '○'}
                </span>

                {/* Label */}
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-sm font-medium whitespace-nowrap">
                    {getPhaseLabel(phase)}
                  </span>
                  {hasProblemMeta && problemDetails && (phase === 'DIAGNOSING' || phase === 'REPAIRING') && (
                    <span className="text-[11px] whitespace-nowrap">
                      {problemDetails}
                    </span>
                  )}
                </div>
              </button>

              {/* Arrow */}
              {index < ALL_PHASES.length - 1 && (
                <svg
                  className="w-4 h-4 text-slate-300 flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile Layout */}
      <div className="md:hidden px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">
              {overduePhase ? '⚠️' : getPhaseIcon(currentState)}
            </span>
            <span className="text-sm font-semibold text-slate-900">
              {currentIndex + 1}/{ALL_PHASES.length} {getPhaseLabel(currentState)}
              {hasProblemMeta && problemDetails && (currentState === 'DIAGNOSING' || currentState === 'REPAIRING') ? (
                <> - {problemDetails}</>
              ) : null}
            </span>
          </div>

          {overduePhase && (
            <span className="text-xs text-red-600 font-medium bg-red-50 px-2 py-1 rounded">
              Temps écoulé
            </span>
          )}
        </div>

        {/* Progress Dots */}
        <div className="flex gap-1">
          {ALL_PHASES.map((phase, index) => {
            const isCompleted = completedStates.includes(phase);
            const isActive = phase === currentState;
            const isClickable = !!onSelectPhase && index <= effectiveIndex;

            return (
              <button
                type="button"
                onClick={() => {
                  if (isClickable) onSelectPhase?.(phase);
                }}
                disabled={!isClickable}
                key={phase}
                className={`
                  h-2 flex-1 rounded-full transition-all
                  ${isCompleted ? 'bg-green-500' : ''}
                  ${isActive && !overduePhase ? 'bg-blue-500' : ''}
                  ${isActive && overduePhase ? 'bg-red-500' : ''}
                  ${!isCompleted && !isActive ? 'bg-slate-200' : ''}
                  ${isClickable ? '' : 'cursor-not-allowed'}
                `}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
