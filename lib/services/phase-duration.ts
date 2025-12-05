'use client';

/**
 * Phase duration calculator
 * Central place to derive timers from business rules.
 */

import { type InterventionContext, type ProblemCycle } from '@/lib/services/intervention-state-machine';

export interface DurationInputs {
  equipmentCount?: number; // Nb d'équipements concernés
  problems?: ProblemCycle[];
  travelEtaMinutes?: number; // ETA Mapbox en minutes
  travelDistanceKm?: number | null; // Distance en km (fallback)
  repairDurationsByType?: Record<string, number>; // type_bris -> minutes
  diagnosticMinutes?: number; // override
  assessmentMinutes?: number; // override
  finalizationMinutes?: number; // override
}

const DEFAULTS = {
  acceptanceMinutes: 10,
  preparationMinutes: 15,
  assessmentPerEquipment: 15,
  diagnosticPerProblem: 5,
  finalizationPerProblem: 5,
  finalizationPerEquipment: 5,
  travelTolerancePct: 0.1, // +10%
};

export function computeAcceptanceMinutes() {
  return DEFAULTS.acceptanceMinutes;
}

export function computePreparationMinutes() {
  return DEFAULTS.preparationMinutes;
}

export function computeTravelMinutes(etaMinutes?: number, distanceKm?: number | null) {
  if (typeof etaMinutes === 'number' && etaMinutes > 0) {
    return etaMinutes * (1 + DEFAULTS.travelTolerancePct);
  }
  // Fallback approximations si ETA inconnue
  if (typeof distanceKm === 'number') {
    // Hypothèse 60 km/h moyenne
    const eta = (distanceKm / 60) * 60;
    return eta * (1 + DEFAULTS.travelTolerancePct);
  }
  return 0;
}

export function computeAssessmentMinutes(equipmentCount?: number, override?: number) {
  if (typeof override === 'number') return override;
  const count = Math.max(0, equipmentCount ?? 0);
  return DEFAULTS.assessmentPerEquipment * count;
}

export function computeDiagnosticMinutes(problems?: ProblemCycle[], override?: number) {
  if (typeof override === 'number') return override;
  const count = Array.isArray(problems) ? problems.length : 0;
  return DEFAULTS.diagnosticPerProblem * count;
}

export function computeRepairMinutes(
  problems?: ProblemCycle[],
  repairDurationsByType?: Record<string, number>,
  fallbackMinutes = 45,
  toleranceMinutes = 15,
) {
  if (!Array.isArray(problems) || problems.length === 0) {
    return fallbackMinutes + toleranceMinutes;
  }
  // Somme des durées estimées des bris (type_bris) + tolérance globale
  const total = problems.reduce((acc, p) => {
    const key = (p.type_bris || '').toLowerCase();
    const base = (repairDurationsByType && repairDurationsByType[key]) || fallbackMinutes;
    return acc + base;
  }, 0);
  return total + toleranceMinutes;
}

export function computeFinalizationMinutes(
  equipmentCount?: number,
  problems?: ProblemCycle[],
  override?: number,
) {
  if (typeof override === 'number') return override;
  const eq = Math.max(0, equipmentCount ?? 0);
  const pb = Array.isArray(problems) ? problems.length : 0;
  return DEFAULTS.finalizationPerEquipment * eq + DEFAULTS.finalizationPerProblem * pb;
}

export function computePoolTotalMinutes(
  ctx: InterventionContext,
  inputs: DurationInputs,
  fallback = 90,
) {
  // Pool = diag + repair estimé
  const diagnostic = computeDiagnosticMinutes(inputs.problems, inputs.diagnosticMinutes);
  const repair = computeRepairMinutes(inputs.problems, inputs.repairDurationsByType, ctx.repairMinutes || 45, ctx.repairToleranceMinutes || 15);
  const total = diagnostic + repair;
  return total > 0 ? total : fallback;
}

