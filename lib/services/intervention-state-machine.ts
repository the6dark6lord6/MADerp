/**
 * Intervention State Machine - Hot Potato Architecture
 * 
 * Gère les 9 états d'une intervention avec timers séparés par phase.
 * Chaque phase a son propre timer avec deadline - Zero temps mort.
 * Principe: Timer crée urgence qui maintient momentum sans micro-gérer.
 * 
 * États (dans l'ordre):
 * 1. PENDING_ACCEPTANCE  - Tech doit accepter (10 min)
 * 2. PREPARATION         - Tech se prépare avant départ (10 min)
 * 3. TRAVELING_TO_SITE   - En route vers site (estimé + tolérance)
 * 4. ASSESSING           - Prise en charge: photos + discussion (20 min)
 * 5. DIAGNOSING          - Vidéo hypothèse diagnostic (configurable)
 * 6. REPAIRING           - Réparation du problème (configurable)
 * 7. FINALIZING          - Photos finales + rapport vocal (15 min)
 * 8. TRAVELING_TO_BASE   - Retour au point de service (estimé + tolérance)
 * 9. COMPLETED           - Terminé → Transfert automatique facturation
 * 
 * Transitions: 11 transitions définies (ACCEPT, START_TRAVEL_TO_SITE, ARRIVE_AT_SITE, etc.)
 * Timer Rules: 
 * - Timer démarre APRÈS soumission des livrables de la phase précédente
 * - Acceptance timer démarre dès création incident
 * - Travel phases: pas de modal 50%/90% si <30km
 * 
 * @see project_rules - Section "Architecture Hot Potato (2025-11-12)"
 * @see NEW_STATE_MACHINE_HOT_POTATO.md - Spec complète
 */

export type InterventionState = 
  | 'PENDING_ACCEPTANCE'  // Tech doit accepter (10 min)
  | 'PREPARATION'         // Tech se prépare avant départ (10 min)
  | 'TRAVELING_TO_SITE'   // En route vers site (estimé + tolérance)
  | 'ASSESSING'           // Prise en charge: photos + discussion (20 min)
  | 'DIAGNOSING'          // Vidéo hypothèse diagnostic (configurable)
  | 'REPAIRING'           // Réparation du problème (configurable)
  | 'FINALIZING'          // Photos finales + rapport (15 min)
  | 'TRAVELING_TO_BASE'   // Retour au point de service (estimé + tolérance)
  | 'COMPLETED';          // Terminé

const POOL_PHASE_STATES: InterventionState[] = ['DIAGNOSING', 'REPAIRING'];

export interface InterventionContext {
  incidentId: string;
  // Client / Equipment
  clientId?: string | null;
  equipmentIds?: string[];
  state: InterventionState;
  currentProblemNumber?: number;
  currentCycleNumber?: number;
  
  // Phase 0: Acceptance (10 min)
  acceptanceStartTime?: Date;
  acceptanceDeadline?: Date;
  
  // Phase 0.5: Preparation (10 min)
  preparationStartTime?: Date;
  preparationDeadline?: Date;
  
  // Phase 1: Travel Forth (estimé + tolérance)
  travelForthStartTime?: Date;
  travelForthEstimatedMinutes?: number;
  travelForthToleranceMinutes?: number;
  travelForthDeadline?: Date;
  travelForthDistanceKm?: number;
  
  // Phase 2: Assessment (15 + 5 = 20 min)
  assessmentStartTime?: Date;
  assessmentMinutes?: number; // 15
  assessmentToleranceMinutes?: number; // 5
  assessmentDeadline?: Date;
  arrivalTime?: Date;
  arrivalDeadline?: Date;
  
  // Phase 3: Diagnostic (configurable par type)
  diagnosticStartTime?: Date;
  diagnosticMinutes?: number; // Configurable
  diagnosticToleranceMinutes?: number;
  diagnosticDeadline?: Date;
  currentDiagnosticCycle?: number;
  
  // Phase 4: Repair (configurable par type)
  repairStartTime?: Date;
  repairMinutes?: number; // Configurable
  repairToleranceMinutes?: number;
  repairDeadline?: Date;
  currentRepairCycle?: number;
  
  // Phase 5: Finalization (15 min)
  finalizationStartTime?: Date;
  finalizationMinutes?: number; // 15
  finalizationDeadline?: Date;
  
  // Phase 6: Travel Back (estimé + tolérance)
  travelBackStartTime?: Date;
  travelBackEstimatedMinutes?: number;
  travelBackToleranceMinutes?: number;
  travelBackDeadline?: Date;
  
  // Completion
  completedTime?: Date;
  
  // Livrables
  deliverablesSubmitted: {
    acceptance: boolean;
    assessment: boolean; // Photos VIN/Odo/Unité/Dommages
    diagnostic: boolean; // Vidéo hypothèse
    repair: boolean; // Vidéo + photos réparation
    finalization: boolean; // Photos finales + rapport
    poolVideo?: boolean;
  };

  // Evidence (URLs stockées pour visualisation)
  assessmentPhotos?: string[];
  diagnosticVideoUrl?: string | null;
  repairVideoUrl?: string | null;
  repairPhotoUrls?: string[];
  finalPhotos?: string[];
  finalReport?: string | null;
  // Bank / timing control
  globalTimeBankMinutes?: number;
  extraMinutesUsed?: number;
  assessmentStopTime?: Date;
  diagnosticStopTime?: Date;
  repairStopTime?: Date;
  finalizationStopTime?: Date;
  travelStopTime?: Date;
  travelBackStopTime?: Date;

  // Deposit
  depositRequired?: boolean;
  depositStatus?: 'pending' | 'received' | 'waived';
  estimatedDepositCents?: number | null;
  requiresAdminApproval?: boolean;

  // Pool (diagnostic + réparation)
  poolStartTime?: Date;
  poolPausedTime?: Date;
  poolTotalMinutes?: number;
  poolUsedMinutes?: number;
  poolMode?: 'diagnostic' | 'repair';
  
  // Logbook / Inspection de conformité
  logbookSubmitted?: boolean; // Inspection véhicule avant départ
  
  // Multi-problems tracking
  problems?: ProblemCycle[];
  problemDescription?: string;
}

const DATE_FIELD_KEYS: Array<keyof InterventionContext> = [
  'acceptanceStartTime',
  'acceptanceDeadline',
  'preparationStartTime',
  'preparationDeadline',
  'travelForthStartTime',
  'travelForthDeadline',
  'assessmentStartTime',
  'assessmentDeadline',
  'arrivalTime',
  'arrivalDeadline',
  'diagnosticStartTime',
  'diagnosticDeadline',
  'repairStartTime',
  'repairDeadline',
  'finalizationStartTime',
  'finalizationDeadline',
  'travelBackStartTime',
  'travelBackDeadline',
  'completedTime',
  'poolStartTime',
  'poolPausedTime',
  'assessmentStopTime',
  'diagnosticStopTime',
  'repairStopTime',
  'finalizationStopTime',
  'travelStopTime',
  'travelBackStopTime',
];

function toDateValue(value: any): Date | undefined {
  if (!value) {
    return undefined;
  }

  if (value instanceof Date) {
    return value;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed;
}

// Multi-problems support
export interface ProblemCycle {
  problemNumber: number;
  description: string;
  type_bris?: string;
  cycles: DiagnosticRepairCycle[];
  resolved: boolean;
}

export interface DiagnosticRepairCycle {
  cycleNumber: number;
  diagnosticStartTime?: Date;
  diagnosticDuration?: number;
  diagnosticVideoUrl?: string;
  repairStartTime?: Date;
  repairDuration?: number;
  repairVideoUrl?: string;
  repairPhotoUrls?: string[];
  beforePhotos?: string[];
  afterPhotos?: string[];
  resolved: boolean;
}

function normalizeCycle(raw: any, fallbackCycleNumber: number): DiagnosticRepairCycle {
  return {
    cycleNumber: typeof raw?.cycleNumber === 'number' ? raw.cycleNumber : fallbackCycleNumber,
    diagnosticStartTime: raw?.diagnosticStartTime ? toDateValue(raw.diagnosticStartTime) : undefined,
    diagnosticDuration: typeof raw?.diagnosticDuration === 'number' ? raw.diagnosticDuration : undefined,
    diagnosticVideoUrl: typeof raw?.diagnosticVideoUrl === 'string' ? raw.diagnosticVideoUrl : undefined,
    repairStartTime: raw?.repairStartTime ? toDateValue(raw.repairStartTime) : undefined,
    repairDuration: typeof raw?.repairDuration === 'number' ? raw.repairDuration : undefined,
    repairVideoUrl: typeof raw?.repairVideoUrl === 'string' ? raw.repairVideoUrl : undefined,
    repairPhotoUrls: Array.isArray(raw?.repairPhotoUrls) ? raw.repairPhotoUrls as string[] : [],
    beforePhotos: Array.isArray(raw?.beforePhotos) ? raw.beforePhotos as string[] : [],
    afterPhotos: Array.isArray(raw?.afterPhotos) ? raw.afterPhotos as string[] : [],
    resolved: Boolean(raw?.resolved),
  };
}

export function normalizeProblems(rawProblems: any[] | undefined, defaultDescription?: string): ProblemCycle[] {
  if (!Array.isArray(rawProblems) || rawProblems.length === 0) {
    if (!defaultDescription) {
      return [];
    }
    return [
      {
        problemNumber: 1,
        description: defaultDescription,
        type_bris: undefined,
        cycles: [],
        resolved: false,
      },
    ];
  }

  return rawProblems.map((raw, idx) => {
    const problemNumber =
      typeof raw?.problemNumber === 'number' ? raw.problemNumber : idx + 1;
    const baseDescription =
      (typeof raw?.description === 'string' && raw.description) ||
      (typeof raw?.type_bris === 'string' && raw.type_bris) ||
      defaultDescription ||
      `Probleme ${problemNumber}`;

    const cyclesArray = Array.isArray(raw?.cycles) ? raw.cycles : [];
    const cycles =
      cyclesArray.length > 0
        ? cyclesArray.map((cycle: any, cIdx: number) =>
            normalizeCycle(cycle, typeof cycle?.cycleNumber === 'number' ? cycle.cycleNumber : cIdx + 1),
          )
        : [];

    return {
      problemNumber,
      description: baseDescription,
      type_bris: typeof raw?.type_bris === 'string' ? raw.type_bris : undefined,
      cycles,
      resolved: Boolean(raw?.resolved),
    };
  });
}

function ensureProblem(
  problems: ProblemCycle[],
  problemNumber: number,
  description?: string,
  typeBris?: string,
): ProblemCycle {
  let problem = problems.find((p) => p.problemNumber === problemNumber);
  if (!problem) {
    problem = {
      problemNumber,
      description: description || typeBris || `Probleme ${problemNumber}`,
      type_bris: typeBris,
      cycles: [],
      resolved: false,
    };
    problems.push(problem);
  } else {
    if (!problem.description && description) {
      problem.description = description;
    }
    if (!problem.type_bris && typeBris) {
      problem.type_bris = typeBris;
    }
  }
  return problem;
}

function ensureCycle(problem: ProblemCycle, cycleNumber: number): DiagnosticRepairCycle {
  let cycle = problem.cycles.find((c) => c.cycleNumber === cycleNumber);
  if (!cycle) {
    cycle = {
      cycleNumber,
      resolved: false,
      repairPhotoUrls: [],
      beforePhotos: [],
      afterPhotos: [],
    };
    problem.cycles.push(cycle);
  }
  return cycle;
}

function getNextCycleNumber(problem: ProblemCycle): number {
  if (!problem.cycles.length) return 1;
  const maxCycle = problem.cycles.reduce((max, c) => Math.max(max, c.cycleNumber || 0), 0);
  return maxCycle + 1;
}

function getNextUnresolvedProblemNumber(problems: ProblemCycle[]): number | null {
  const next = problems.find((p) => !p.resolved);
  return next ? next.problemNumber : null;
}

export type StateTransition = 
  | 'ACCEPT'                  // PENDING_ACCEPTANCE → TRAVELING_TO_SITE
  | 'REFUSE'                  // PENDING_ACCEPTANCE → (retour dispatcher)
  | 'START_TRAVEL_TO_SITE'    // Quitte geofence point de service
  | 'ARRIVE_AT_SITE'          // TRAVELING_TO_SITE → ASSESSING
  | 'COMPLETE_ASSESSMENT'     // ASSESSING livrables complétés
  | 'START_POOL'              // ASSESSING → DIAGNOSING (démarre pool)
  | 'SWITCH_MODE'             // DIAGNOSING ↔ REPAIRING
  | 'PAUSE_POOL'              // Pause pool timer
  | 'RESUME_POOL'             // Reprise pool timer
  | 'SOLUTION_FOUND'          // Pool résolu → FINALIZING
  | 'COMPLETE_DIAGNOSTIC'     // DIAGNOSING → REPAIRING (vidéo soumise)
  | 'COMPLETE_REPAIR'         // REPAIRING → FINALIZING (si résolu) ou DIAGNOSING (si non)
  | 'COMPLETE_FINALIZATION'   // FINALIZING → TRAVELING_TO_BASE
  | 'START_TRAVEL_TO_BASE'    // Quitte geofence site
  | 'ARRIVE_AT_BASE'          // TRAVELING_TO_BASE → COMPLETED
  | 'REQUEST_EXTENSION'       // N'importe quel état → Demande prolongation
  | 'HARD_FAIL_PROBLEM';      // Marquer un bris comme non résolvable (arrête timers bris)

export interface StateTransitionResult {
  success: boolean;
  newState: InterventionState;
  newContext: InterventionContext;
  errors?: string[];
  warnings?: string[];
}

/**
 * Valide si une transition est permise
 */
function canTransition(from: InterventionState, transition: StateTransition): boolean {
  const validTransitions: Record<InterventionState, StateTransition[]> = {
    PENDING_ACCEPTANCE: ['ACCEPT', 'REFUSE'],
    PREPARATION: ['START_TRAVEL_TO_SITE', 'REQUEST_EXTENSION'],
    TRAVELING_TO_SITE: ['ARRIVE_AT_SITE', 'REQUEST_EXTENSION'],
    ASSESSING: ['COMPLETE_ASSESSMENT', 'START_POOL', 'REQUEST_EXTENSION'],
    DIAGNOSING: ['SWITCH_MODE', 'PAUSE_POOL', 'RESUME_POOL', 'SOLUTION_FOUND', 'COMPLETE_DIAGNOSTIC', 'REQUEST_EXTENSION'],
    REPAIRING: ['SWITCH_MODE', 'PAUSE_POOL', 'RESUME_POOL', 'SOLUTION_FOUND', 'COMPLETE_REPAIR', 'REQUEST_EXTENSION'],
    FINALIZING: ['COMPLETE_FINALIZATION', 'REQUEST_EXTENSION'],
    TRAVELING_TO_BASE: ['START_TRAVEL_TO_BASE', 'ARRIVE_AT_BASE', 'REQUEST_EXTENSION'],
    COMPLETED: [], // État final
  };

  return validTransitions[from].includes(transition);
}

/**
 * Calcule le temps écoulé pour une phase donnée
 */
function calculatePhaseElapsed(startTime: Date | undefined): number {
  if (!startTime) return 0;
  const now = Date.now();
  const elapsed = (now - startTime.getTime()) / 1000 / 60; // en minutes
  return Math.max(0, elapsed);
}

function minutesBetween(startTime?: Date, endTime?: Date): number {
  if (!startTime || !endTime) return 0;
  return Math.max(0, (endTime.getTime() - startTime.getTime()) / 60000);
}

function recordPhaseStop(
  context: InterventionContext,
  startTime: Date | undefined,
  deadline: Date | undefined,
  stopKey: keyof InterventionContext,
  warnings: string[],
): void {
  const stopAt = new Date();
  (context as any)[stopKey] = stopAt;

  const plannedMinutes = minutesBetween(startTime, deadline);
  const elapsedMinutes = minutesBetween(startTime, stopAt);

  if (plannedMinutes <= 0 || elapsedMinutes <= plannedMinutes) {
    return;
  }

  const overage = Math.max(0, elapsedMinutes - plannedMinutes);
  if (overage <= 0) {
    return;
  }

  const bank = context.globalTimeBankMinutes ?? 0;
  const bankUsed = Math.min(bank, overage);
  const remainingOverage = overage - bankUsed;

  if (bankUsed > 0) {
    context.globalTimeBankMinutes = bank - bankUsed;
    warnings.push(`Used ${Math.round(bankUsed)}min from global time bank for ${String(stopKey)}`);
  }

  if (remainingOverage > 0) {
    context.extraMinutesUsed = (context.extraMinutesUsed ?? 0) + remainingOverage;
    warnings.push(`Overage +${Math.round(remainingOverage)}min on ${String(stopKey)}`);
  }
}

/**
 * Execute une transition d'état
 */
export function executeTransition(
  context: InterventionContext,
  transition: StateTransition,
  payload?: any
): StateTransitionResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const bypassGuards = Boolean(payload?.bypassGuards);

  // Vérifie si transition permise
  if (!canTransition(context.state, transition)) {
    return {
      success: false,
      newState: context.state,
      newContext: context,
      errors: [`Transition ${transition} not allowed from state ${context.state}`],
    };
  }

  let newState = context.state;
  const newContext = { ...context };
  newContext.problems = normalizeProblems(newContext.problems, newContext.problemDescription);
  if (!newContext.currentProblemNumber && newContext.problems.length > 0) {
    newContext.currentProblemNumber = newContext.problems[0].problemNumber;
  }
  if (typeof newContext.globalTimeBankMinutes !== 'number') {
    newContext.globalTimeBankMinutes = typeof payload?.globalTimeBankMinutes === 'number' ? payload.globalTimeBankMinutes : 0;
  }
  if (typeof newContext.extraMinutesUsed !== 'number') {
    newContext.extraMinutesUsed = 0;
  }

  switch (transition) {
    case 'ACCEPT':
      // PENDING_ACCEPTANCE → PREPARATION
      // Tech accepte l'intervention → Timer préparation démarre
      newState = 'PREPARATION';
      
      // Timer Preparation démarre maintenant
      newContext.preparationStartTime = new Date();
      newContext.preparationDeadline = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
      newContext.deliverablesSubmitted.acceptance = true;
      break;
    
    case 'REFUSE':
      // PENDING_ACCEPTANCE → Retour à dispatcher
      // Incident reste en 'created', tech removed
      // Pas de changement d'état, mais on marque le refus pour log éventuel
      warnings.push('Intervention refused by tech');
      break;
    
    case 'START_TRAVEL_TO_SITE':
      // PREPARATION → TRAVELING_TO_SITE
      // Tech quitte geofence point de service
      // Timer Travel démarre maintenant
      if (context.state !== 'PREPARATION') {
        errors.push('Must be in PREPARATION state');
      }
      if (newContext.depositRequired && newContext.depositStatus !== 'received' && !bypassGuards) {
        errors.push('Deposit not received');
        break;
      }
      newState = 'TRAVELING_TO_SITE';
      
      if (newContext.depositRequired && newContext.depositStatus !== 'received' && bypassGuards) {
        warnings.push('Deposit guard bypassed');
      }
      if (typeof payload?.globalTimeBankMinutes === 'number') {
        newContext.globalTimeBankMinutes = payload.globalTimeBankMinutes;
      }
      newContext.travelStopTime = undefined;
      newContext.travelForthStartTime = new Date();
      newContext.travelForthEstimatedMinutes = payload?.estimatedMinutes || 30;
      newContext.travelForthToleranceMinutes = payload?.toleranceMinutes || 10;
      newContext.travelForthDistanceKm = payload?.distanceKm || 0;
      const travelMinutes =
        (newContext.travelForthEstimatedMinutes ?? 0) +
        (newContext.travelForthToleranceMinutes ?? 0);
      newContext.travelForthDeadline = new Date(Date.now() + travelMinutes * 60 * 1000);
      break;
    
    case 'ARRIVE_AT_SITE':
      // TRAVELING_TO_SITE → ASSESSING
      // Geofence enter site détecté
      newState = 'ASSESSING';
      
      const arrivalNow = new Date();
      newContext.arrivalTime = arrivalNow;
      recordPhaseStop(
        newContext,
        newContext.travelForthStartTime,
        newContext.travelForthDeadline,
        'travelStopTime',
        warnings,
      );
      
      // Timer Assessment démarre maintenant
      newContext.assessmentStartTime = arrivalNow;
      newContext.assessmentMinutes = payload?.assessmentMinutes || 15;
      newContext.assessmentToleranceMinutes = payload?.toleranceMinutes || 5;
      const assessmentMinutes =
        (newContext.assessmentMinutes ?? 0) + (newContext.assessmentToleranceMinutes ?? 0);
      const assessmentDeadline = new Date(arrivalNow.getTime() + assessmentMinutes * 60 * 1000);
      newContext.assessmentDeadline = assessmentDeadline;
      newContext.arrivalDeadline = assessmentDeadline;
      break;

    case 'COMPLETE_ASSESSMENT':
      // Photos assessment soumises
      newContext.deliverablesSubmitted.assessment = true;
      if (payload?.assessmentPhotos) {
        newContext.assessmentPhotos = payload.assessmentPhotos;
      }
      if (payload?.problemDescription) {
        newContext.problemDescription = payload.problemDescription;
      }
      if (!newContext.problems.length && payload?.problemDescription) {
        newContext.problems = normalizeProblems(
          [{ problemNumber: 1, description: payload.problemDescription }],
          payload.problemDescription,
        );
        newContext.currentProblemNumber = 1;
      }
      recordPhaseStop(
        newContext,
        newContext.assessmentStartTime,
        newContext.assessmentDeadline,
        'assessmentStopTime',
        warnings,
      );
      break;

    case 'HARD_FAIL_PROBLEM': {
      const problemNumber =
        payload?.problemNumber ?? newContext.currentProblemNumber ?? newContext.problems[0]?.problemNumber ?? 1;
      const problem = ensureProblem(newContext.problems, problemNumber, payload?.problemDescription, payload?.type_bris);
      const cycleNumber =
        payload?.cycleNumber ?? newContext.currentCycleNumber ?? problem.cycles[problem.cycles.length - 1]?.cycleNumber ?? 1;
      const cycle = ensureCycle(problem, cycleNumber);

      cycle.resolved = false;
      problem.resolved = false;
      cycle.repairDuration = 0;
      cycle.diagnosticDuration = 0;
      newContext.poolUsedMinutes = calculatePoolElapsed(newContext);
      newContext.poolStartTime = undefined;
      newContext.poolPausedTime = undefined;
      recordPhaseStop(
        newContext,
        newContext.diagnosticStartTime,
        newContext.diagnosticDeadline,
        'diagnosticStopTime',
        warnings,
      );
      recordPhaseStop(
        newContext,
        newContext.repairStartTime,
        newContext.repairDeadline,
        'repairStopTime',
        warnings,
      );
      newContext.deliverablesSubmitted.diagnostic = true;
      newContext.deliverablesSubmitted.repair = true;

      warnings.push('Problem marked as hard fail');
      break;
    }

    case 'START_POOL':
      if (context.state !== 'ASSESSING') {
        errors.push('Pool can only start after assessment');
        break;
      }
      if (!newContext.deliverablesSubmitted.assessment) {
        errors.push('Assessment deliverables not submitted');
        break;
      }
      if (newContext.depositRequired && newContext.depositStatus !== 'received' && !bypassGuards) {
        errors.push('Deposit not received');
        break;
      }

      newState = 'DIAGNOSING';
      if (newContext.depositRequired && newContext.depositStatus !== 'received' && bypassGuards) {
        warnings.push('Deposit guard bypassed');
      }
      if (typeof payload?.globalTimeBankMinutes === 'number') {
        newContext.globalTimeBankMinutes = payload.globalTimeBankMinutes;
      }
      newContext.diagnosticStartTime = new Date();
      newContext.diagnosticMinutes = payload?.diagnosticMinutes || newContext.diagnosticMinutes || 30;
      newContext.diagnosticToleranceMinutes = payload?.toleranceMinutes || newContext.diagnosticToleranceMinutes || 10;
      newContext.currentDiagnosticCycle = 1;
      const diagnosticMinutes =
        (newContext.diagnosticMinutes ?? 0) + (newContext.diagnosticToleranceMinutes ?? 0);
      newContext.diagnosticDeadline = new Date(Date.now() + diagnosticMinutes * 60 * 1000);
      newContext.diagnosticStopTime = undefined;

      newContext.poolStartTime = new Date();
      newContext.poolPausedTime = undefined;
      newContext.poolTotalMinutes = payload?.poolTotalMinutes || newContext.poolTotalMinutes || 90;
      newContext.poolUsedMinutes = newContext.poolUsedMinutes || 0;
      newContext.poolMode = 'diagnostic';
      newContext.currentProblemNumber = newContext.currentProblemNumber || getNextUnresolvedProblemNumber(newContext.problems) || 1;
      newContext.currentCycleNumber = 1;
      break;
    
    case 'SWITCH_MODE':
      if (!isPoolState(context.state)) {
        errors.push('Pool must be active to switch mode');
        break;
      }
      const elapsedBeforeSwitch = calculatePoolElapsed(newContext);
      newContext.poolUsedMinutes = elapsedBeforeSwitch;
      newContext.poolPausedTime = undefined;

      if (context.state === 'DIAGNOSING') {
        recordPhaseStop(
          newContext,
          newContext.diagnosticStartTime,
          newContext.diagnosticDeadline,
          'diagnosticStopTime',
          warnings,
        );
        newState = 'REPAIRING';
        newContext.poolMode = 'repair';
        newContext.repairStartTime = new Date();
        newContext.repairMinutes = payload?.repairMinutes || newContext.repairMinutes || 45;
        newContext.repairToleranceMinutes = payload?.toleranceMinutes || newContext.repairToleranceMinutes || 15;
        const repairMinutes =
          (newContext.repairMinutes ?? 0) + (newContext.repairToleranceMinutes ?? 0);
        newContext.repairDeadline = new Date(Date.now() + repairMinutes * 60 * 1000);
        newContext.repairStopTime = undefined;
      } else {
        recordPhaseStop(
          newContext,
          newContext.repairStartTime,
          newContext.repairDeadline,
          'repairStopTime',
          warnings,
        );
        newState = 'DIAGNOSING';
        newContext.poolMode = 'diagnostic';
        newContext.diagnosticStartTime = new Date();
        newContext.diagnosticMinutes = payload?.diagnosticMinutes || newContext.diagnosticMinutes || 30;
        newContext.diagnosticToleranceMinutes =
          payload?.toleranceMinutes || newContext.diagnosticToleranceMinutes || 10;
        const diagnosticMinutes =
          (newContext.diagnosticMinutes ?? 0) + (newContext.diagnosticToleranceMinutes ?? 0);
        newContext.diagnosticDeadline = new Date(Date.now() + diagnosticMinutes * 60 * 1000);
        newContext.diagnosticStopTime = undefined;
      }
      newContext.poolStartTime = new Date();
      break;

    case 'PAUSE_POOL':
      if (!isPoolState(context.state)) {
        errors.push('Pool must be active to pause');
        break;
      }
      if (newContext.poolPausedTime) {
        errors.push('Pool already paused');
        break;
      }
      newContext.poolPausedTime = new Date();
      newContext.poolUsedMinutes = calculatePoolElapsed(newContext);
      if (context.state === 'DIAGNOSING') {
        recordPhaseStop(
          newContext,
          newContext.diagnosticStartTime,
          newContext.diagnosticDeadline,
          'diagnosticStopTime',
          warnings,
        );
      }
      if (context.state === 'REPAIRING') {
        recordPhaseStop(
          newContext,
          newContext.repairStartTime,
          newContext.repairDeadline,
          'repairStopTime',
          warnings,
        );
      }
      newContext.poolStartTime = undefined;
      break;

    case 'RESUME_POOL':
      if (!isPoolState(context.state)) {
        errors.push('Pool must be active to resume');
        break;
      }
      if (!newContext.poolPausedTime) {
        errors.push('Pool is not paused');
        break;
      }
      newContext.poolPausedTime = undefined;
      newContext.poolStartTime = new Date();
      break;

    case 'SOLUTION_FOUND':
      if (!isPoolState(context.state)) {
        errors.push('Solution can only be registered during pool');
        break;
      }
      newContext.poolUsedMinutes = calculatePoolElapsed(newContext);
      newContext.poolStartTime = undefined;
      newContext.poolPausedTime = undefined;
      if (context.state === 'DIAGNOSING') {
        recordPhaseStop(
          newContext,
          newContext.diagnosticStartTime,
          newContext.diagnosticDeadline,
          'diagnosticStopTime',
          warnings,
        );
      }
      if (context.state === 'REPAIRING') {
        recordPhaseStop(
          newContext,
          newContext.repairStartTime,
          newContext.repairDeadline,
          'repairStopTime',
          warnings,
        );
      }

      newState = 'FINALIZING';
      newContext.finalizationStartTime = new Date();
      newContext.finalizationMinutes = payload?.finalizationMinutes || newContext.finalizationMinutes || 15;
      const finalizationMinutes = newContext.finalizationMinutes ?? 0;
      newContext.finalizationDeadline = new Date(Date.now() + finalizationMinutes * 60 * 1000);
      break;

    case 'COMPLETE_DIAGNOSTIC': {
      const problemNumber =
        payload?.problemNumber ?? newContext.currentProblemNumber ?? newContext.problems[0]?.problemNumber ?? 1;
      const cycleNumber =
        payload?.cycleNumber ?? getNextCycleNumber(ensureProblem(newContext.problems, problemNumber));
      const problem = ensureProblem(newContext.problems, problemNumber, payload?.problemDescription, payload?.type_bris);
      const cycle = ensureCycle(problem, cycleNumber);

      newContext.deliverablesSubmitted.diagnostic = true;
      if (payload?.diagnosticVideoUrl) {
        newContext.diagnosticVideoUrl = payload.diagnosticVideoUrl;
        cycle.diagnosticVideoUrl = payload.diagnosticVideoUrl;
      }
      cycle.resolved = false;
      problem.resolved = false;
      newContext.currentProblemNumber = problemNumber;
      newContext.currentCycleNumber = cycleNumber;
      newContext.currentDiagnosticCycle = cycleNumber;

      newState = 'REPAIRING';
      newContext.repairStartTime = new Date();
      newContext.repairMinutes = payload?.repairMinutes || 45;
      newContext.repairToleranceMinutes = payload?.toleranceMinutes || 15;
      newContext.currentRepairCycle = cycleNumber;
      const repairMinutes =
        (newContext.repairMinutes ?? 0) + (newContext.repairToleranceMinutes ?? 0);
      newContext.repairDeadline = new Date(Date.now() + repairMinutes * 60 * 1000);
      newContext.poolMode = 'repair';
      recordPhaseStop(
        newContext,
        newContext.diagnosticStartTime,
        newContext.diagnosticDeadline,
        'diagnosticStopTime',
        warnings,
      );
      newContext.poolUsedMinutes = calculatePoolElapsed(newContext);
      newContext.poolStartTime = new Date();
      newContext.poolPausedTime = undefined;
      newContext.repairStopTime = undefined;
      break;
    }

    case 'COMPLETE_REPAIR': {
      const problemNumber =
        payload?.problemNumber ?? newContext.currentProblemNumber ?? newContext.problems[0]?.problemNumber ?? 1;
      const problem = ensureProblem(newContext.problems, problemNumber, payload?.problemDescription, payload?.type_bris);
      const cycleNumber =
        payload?.cycleNumber ?? newContext.currentCycleNumber ?? problem.cycles[problem.cycles.length - 1]?.cycleNumber ?? 1;
      const cycle = ensureCycle(problem, cycleNumber);

      newContext.currentProblemNumber = problemNumber;
      newContext.currentCycleNumber = cycleNumber;
      newContext.currentRepairCycle = cycleNumber;
      newContext.deliverablesSubmitted.repair = true;

      if (payload?.repairVideoUrl) {
        newContext.repairVideoUrl = payload.repairVideoUrl;
        cycle.repairVideoUrl = payload.repairVideoUrl;
      }
      if (payload?.repairPhotos) {
        newContext.repairPhotoUrls = payload.repairPhotos;
        cycle.repairPhotoUrls = payload.repairPhotos;
      }
      if (payload?.beforePhotos) {
        cycle.beforePhotos = payload.beforePhotos;
      }
      if (payload?.afterPhotos) {
        cycle.afterPhotos = payload.afterPhotos;
      }

      const problemResolved = Boolean(payload?.problemResolved);
      cycle.resolved = problemResolved;
      problem.resolved = problemResolved;

      const poolElapsed = calculatePoolElapsed(newContext);
      newContext.poolUsedMinutes = poolElapsed;
      newContext.poolPausedTime = undefined;
      recordPhaseStop(
        newContext,
        newContext.repairStartTime,
        newContext.repairDeadline,
        'repairStopTime',
        warnings,
      );

      if (problemResolved) {
        const nextProblemNumber = getNextUnresolvedProblemNumber(newContext.problems);
        if (nextProblemNumber !== null) {
          newState = 'DIAGNOSING';
          newContext.poolMode = 'diagnostic';
          newContext.poolStartTime = new Date();
          newContext.currentProblemNumber = nextProblemNumber;
          const nextProblem = ensureProblem(newContext.problems, nextProblemNumber);
          const nextCycleNumber = getNextCycleNumber(nextProblem);
          newContext.currentDiagnosticCycle = nextCycleNumber;
          ensureCycle(nextProblem, nextCycleNumber);
          newContext.deliverablesSubmitted.diagnostic = false;
          newContext.deliverablesSubmitted.repair = false;
          newContext.diagnosticStartTime = new Date();
          newContext.diagnosticMinutes = payload?.diagnosticMinutes || newContext.diagnosticMinutes || 30;
          newContext.diagnosticToleranceMinutes =
            payload?.toleranceMinutes || newContext.diagnosticToleranceMinutes || 10;
          const diagnosticMinutes =
            (newContext.diagnosticMinutes ?? 0) + (newContext.diagnosticToleranceMinutes ?? 0);
          newContext.diagnosticDeadline = new Date(Date.now() + diagnosticMinutes * 60 * 1000);
          newContext.diagnosticStopTime = undefined;
        } else {
          newState = 'FINALIZING';
          newContext.poolStartTime = undefined;
          newContext.poolPausedTime = undefined;

          newContext.finalizationStartTime = new Date();
          newContext.finalizationMinutes = payload?.finalizationMinutes || 15;
          const finalizationMinutes = newContext.finalizationMinutes ?? 0;
          newContext.finalizationDeadline = new Date(
            Date.now() + finalizationMinutes * 60 * 1000
          );
        }
      } else {
        newState = 'DIAGNOSING';
        newContext.poolMode = 'diagnostic';
        newContext.poolStartTime = new Date();
        newContext.poolPausedTime = undefined;

        const nextCycleNumber = getNextCycleNumber(problem);
        newContext.currentDiagnosticCycle = nextCycleNumber;
        newContext.currentCycleNumber = nextCycleNumber;
        newContext.diagnosticStartTime = new Date();
        newContext.diagnosticDeadline = new Date(
          Date.now() + ((newContext.diagnosticMinutes || 30) + (newContext.diagnosticToleranceMinutes || 10)) * 60 * 1000
        );
        ensureCycle(problem, nextCycleNumber);
        newContext.deliverablesSubmitted.diagnostic = false;
        newContext.diagnosticStopTime = undefined;
      }
      break;
    }
    
    case 'COMPLETE_FINALIZATION':
      // FINALIZING → TRAVELING_TO_BASE
      // Photos finales + rapport soumis
      newState = 'TRAVELING_TO_BASE';
      
      // Marquer finalization comme complété
      newContext.deliverablesSubmitted.finalization = true;
      if (payload?.finalPhotos) {
        newContext.finalPhotos = payload.finalPhotos;
      }
      if (payload?.finalReport) {
        newContext.finalReport = payload.finalReport;
      }
      recordPhaseStop(
        newContext,
        newContext.finalizationStartTime,
        newContext.finalizationDeadline,
        'finalizationStopTime',
        warnings,
      );
      break;
    
    case 'START_TRAVEL_TO_BASE':
      // Tech quitte geofence site
      // Timer Travel Back démarre maintenant
      if (context.state !== 'TRAVELING_TO_BASE') {
        errors.push('Must be in TRAVELING_TO_BASE state');
      }
      
      newContext.travelBackStopTime = undefined;
      newContext.travelBackStartTime = new Date();
      newContext.travelBackEstimatedMinutes = payload?.estimatedMinutes || 30;
      newContext.travelBackToleranceMinutes = payload?.toleranceMinutes || 10;
      const travelBackMinutes =
        (newContext.travelBackEstimatedMinutes ?? 0) + (newContext.travelBackToleranceMinutes ?? 0);
      newContext.travelBackDeadline = new Date(Date.now() + travelBackMinutes * 60 * 1000);
      break;
    
    case 'ARRIVE_AT_BASE':
      // TRAVELING_TO_BASE → COMPLETED
      // Geofence enter point de service
      newState = 'COMPLETED';
      recordPhaseStop(
        newContext,
        newContext.travelBackStartTime,
        newContext.travelBackDeadline,
        'travelBackStopTime',
        warnings,
      );
      newContext.completedTime = new Date();
      break;
    
    case 'REQUEST_EXTENSION':
      // Demande prolongation pour n'importe quelle phase
      // Ne change pas l'état, juste la deadline
      const additionalMinutes = payload?.additionalMinutes || 5;
      let remainingExtension = additionalMinutes;
      if (remainingExtension > 0) {
        const bank = newContext.globalTimeBankMinutes ?? 0;
        const fromBank = Math.min(bank, remainingExtension);
        if (fromBank > 0) {
          newContext.globalTimeBankMinutes = bank - fromBank;
          remainingExtension -= fromBank;
          warnings.push(`Used ${fromBank}min from global time bank`);
        }
        if (remainingExtension > 0) {
          newContext.extraMinutesUsed = (newContext.extraMinutesUsed ?? 0) + remainingExtension;
          warnings.push(`Extension beyond bank: +${remainingExtension}min`);
        }
      }
      
      switch (context.state) {
        case 'TRAVELING_TO_SITE':
          if (newContext.travelForthDeadline) {
            newContext.travelForthDeadline = new Date(
              newContext.travelForthDeadline.getTime() + (additionalMinutes * 60 * 1000)
            );
          }
          break;
        case 'ASSESSING':
          if (newContext.assessmentDeadline) {
            newContext.assessmentDeadline = new Date(
              newContext.assessmentDeadline.getTime() + (additionalMinutes * 60 * 1000)
            );
          }
          break;
        case 'DIAGNOSING':
          if (newContext.diagnosticDeadline) {
            newContext.diagnosticDeadline = new Date(
              newContext.diagnosticDeadline.getTime() + (additionalMinutes * 60 * 1000)
            );
          }
          break;
        case 'REPAIRING':
          if (newContext.repairDeadline) {
            newContext.repairDeadline = new Date(
              newContext.repairDeadline.getTime() + (additionalMinutes * 60 * 1000)
            );
          }
          break;
        case 'FINALIZING':
          if (newContext.finalizationDeadline) {
            newContext.finalizationDeadline = new Date(
              newContext.finalizationDeadline.getTime() + (additionalMinutes * 60 * 1000)
            );
          }
          break;
        case 'TRAVELING_TO_BASE':
          if (newContext.travelBackDeadline) {
            newContext.travelBackDeadline = new Date(
              newContext.travelBackDeadline.getTime() + (additionalMinutes * 60 * 1000)
            );
          }
          break;
      }
      break;

    default:
      errors.push(`Unknown transition: ${transition}`);
  }

  // Check pool time exceeded
  if (isPoolState(newState) || isPoolState(context.state)) {
    const elapsed = calculatePoolElapsed(newContext);
    const total = newContext.poolTotalMinutes || 0;
    
    if (elapsed > total) {
      warnings.push(`Pool time exceeded: ${Math.round(elapsed)}min / ${total}min`);
    }
  }

  // CRITICAL: Update state in context before returning
  newContext.state = newState;

  return {
    success: errors.length === 0,
    newState,
    newContext,
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Calcule le pourcentage de temps utilisé dans le pool
 */
export function calculatePoolProgress(context: InterventionContext): number {
  if (!context.poolStartTime || !context.poolTotalMinutes) {
    return 0;
  }

  const elapsed = calculatePoolElapsed(context);
  return Math.min(100, (elapsed / context.poolTotalMinutes) * 100);
}

/**
 * Détermine quel prompt afficher selon le temps pool
 */
export function getPoolPrompt(context: InterventionContext): 'none' | '50%' | '90%' | '100%' {
  if (!isPoolState(context.state) || context.poolPausedTime) {
    return 'none';
  }

  const progress = calculatePoolProgress(context);

  if (progress >= 100) return '100%';
  if (progress >= 90) return '90%';
  if (progress >= 50) return '50%';
  
  return 'none';
}

/**
 * Crée un contexte initial pour une nouvelle intervention
 */
export function createInitialContext(incidentId: string, initialProblems?: any[]): InterventionContext {
  const normalizedProblems = normalizeProblems(initialProblems, undefined);
  const firstProblemNumber = normalizedProblems[0]?.problemNumber;

  return {
    incidentId,
    state: 'PENDING_ACCEPTANCE',
    acceptanceStartTime: new Date(),
    acceptanceDeadline: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
    deliverablesSubmitted: {
      acceptance: false,
      assessment: false,
      diagnostic: false,
      repair: false,
      finalization: false,
      poolVideo: false,
    },
    logbookSubmitted: false, // Pas encore soumis
    problems: normalizedProblems,
    currentProblemNumber: firstProblemNumber,
    currentCycleNumber: normalizedProblems.length > 0 ? 1 : undefined,
    poolUsedMinutes: 0,
    assessmentPhotos: [],
    diagnosticVideoUrl: null,
    repairVideoUrl: null,
    repairPhotoUrls: [],
    finalPhotos: [],
    finalReport: null,
    globalTimeBankMinutes: 0,
    extraMinutesUsed: 0,
    depositRequired: false,
    depositStatus: 'pending',
    estimatedDepositCents: null,
    requiresAdminApproval: false,
  };
}

/**
 * Convertit les champs de date sérialisés en objets Date.
 */
export function hydrateInterventionContext(context: InterventionContext): InterventionContext {
  const hydrated = { ...context };

  for (const key of DATE_FIELD_KEYS) {
    const value = hydrated[key];
    if (!value) {
      continue;
    }

    const parsed = toDateValue(value);
    if (parsed) {
      (hydrated as any)[key] = parsed;
    } else {
      (hydrated as any)[key] = undefined;
    }
  }

  return hydrated;
}

/**
 * Indique si l'état courant correspond à la phase pool (diagnostic/réparation).
 */
export function isPoolState(state?: InterventionState): boolean {
  if (!state) {
    return false;
  }
  return POOL_PHASE_STATES.includes(state);
}

/**
 * Calcule le temps total écoulé dans le pool (minutes).
 */
export function calculatePoolElapsed(context: InterventionContext): number {
  const baseMinutes = context.poolUsedMinutes || 0;
  const start = toDateValue(context.poolStartTime);

  if (!start) {
    return baseMinutes;
  }

  const pausedAt = toDateValue(context.poolPausedTime);
  const reference = pausedAt ?? new Date();
  const deltaMinutes = Math.max(0, (reference.getTime() - start.getTime()) / 60000);

  return baseMinutes + deltaMinutes;
}

