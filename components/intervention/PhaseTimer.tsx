/**
 * PhaseTimer Component (Desktop)
 * 
 * Visual timer showing phase progress with color-coded urgency
 */

'use client';

import { getProgressColorClasses } from '@/lib/utils/phase-helpers';

interface PhaseTimerProps {
  phaseName: string;
  startTime: Date;
  deadlineTime: Date;
  elapsedMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  percentage: number;
  isOverdue: boolean;
  bankMinutes?: number;
  extraMinutesUsed?: number;
  overageMinutes?: number;
}

export function PhaseTimer({
  phaseName,
  startTime,
  deadlineTime,
  elapsedMinutes,
  totalMinutes,
  remainingMinutes,
  percentage,
  isOverdue,
  bankMinutes = 0,
  extraMinutesUsed = 0,
  overageMinutes = 0,
}: PhaseTimerProps) {
  const colors = getProgressColorClasses(percentage);
  const bankDisplay = Math.max(0, Math.round(bankMinutes));
  const extraDisplay = Math.max(0, Math.round(extraMinutesUsed));
  const overDisplay = Math.max(0, Math.round(overageMinutes));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">⏱️</span>
          <span className="font-semibold text-slate-900">{phaseName}</span>
        </div>

        {isOverdue && (
          <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded">
            ⚠️ Dépassement
          </span>
        )}
      </div>

      {/* Progress Bar */}
      <div className="relative w-full h-4 bg-slate-100 rounded-full overflow-hidden mb-3">
        <div
          className={`
            h-full ${colors.bg} transition-all duration-500
            ${percentage >= 90 ? 'animate-pulse' : ''}
          `}
          style={{ width: `${Math.min(100, percentage)}%` }}
        />
      </div>

      {/* Time Details */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <span className="text-slate-600">
            <span className="font-semibold text-slate-900">{elapsedMinutes}</span>
            {' / '}
            {totalMinutes} min
          </span>

          <span className={`font-medium ${colors.text}`}>
            {percentage.toFixed(0)}%
          </span>
        </div>

        <span className="text-slate-600">
          {isOverdue ? (
            <span className="text-red-600 font-semibold">
              Dépassé: +{Math.abs(remainingMinutes)} min
            </span>
          ) : (
            <>
              Reste: <span className="font-semibold text-slate-900">{remainingMinutes}</span> min
            </>
          )}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="font-medium">
          Banque temps: <span className="text-slate-900">{bankDisplay} min</span>
        </span>
        {extraDisplay > 0 && (
          <span className="text-amber-700 font-medium">Overage cumulé: +{extraDisplay} min</span>
        )}
        {overDisplay > 0 && (
          <span className="text-red-700 font-semibold">
            Dépassement en cours: +{overDisplay} min
          </span>
        )}
      </div>
    </div>
  );
}
