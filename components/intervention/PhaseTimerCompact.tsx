/**
 * PhaseTimerCompact Component (Mobile)
 * 
 * Compact timer for mobile sticky header
 */

'use client';

import { getProgressColorClasses } from '@/lib/utils/phase-helpers';

interface PhaseTimerCompactProps {
  phaseName: string;
  elapsedMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  percentage: number;
  isOverdue: boolean;
  bankMinutes?: number;
  extraMinutesUsed?: number;
  overageMinutes?: number;
}

export function PhaseTimerCompact({
  phaseName,
  elapsedMinutes,
  totalMinutes,
  remainingMinutes,
  percentage,
  isOverdue,
  bankMinutes = 0,
  extraMinutesUsed = 0,
  overageMinutes = 0,
}: PhaseTimerCompactProps) {
  const colors = getProgressColorClasses(percentage);
  const bankDisplay = Math.max(0, Math.round(bankMinutes));
  const extraDisplay = Math.max(0, Math.round(extraMinutesUsed));
  const overDisplay = Math.max(0, Math.round(overageMinutes));

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-2">
      <div className="flex items-center justify-between mb-1.5">
        {/* Left: Icon + Time */}
        <div className="flex items-center gap-2">
          <span className="text-lg">⏱️</span>
          <span className="text-sm font-medium text-slate-900">
            {elapsedMinutes} / {totalMinutes} min
          </span>
          <span className={`text-xs font-semibold ${colors.text}`}>
            {percentage.toFixed(0)}%
          </span>
        </div>

        {/* Right: Remaining */}
        <span className="text-xs">
          {isOverdue ? (
            <span className="text-red-600 font-medium">
              ⚠️ +{Math.abs(remainingMinutes)} min
            </span>
          ) : (
            <span className="text-slate-600">
              Reste {remainingMinutes} min
            </span>
          )}
        </span>
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
        <span>Banque: {bankDisplay} min</span>
        <span className="flex items-center gap-2">
          {extraDisplay > 0 && <span className="text-amber-700">Overage: +{extraDisplay}m</span>}
          {overDisplay > 0 && <span className="text-red-700">Dépassement: +{overDisplay}m</span>}
        </span>
      </div>

      {/* Mini Progress Bar */}
      <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`
            h-full ${colors.bg} transition-all duration-500
            ${percentage >= 90 ? 'animate-pulse' : ''}
          `}
          style={{ width: `${Math.min(100, percentage)}%` }}
        />
      </div>
    </div>
  );
}
