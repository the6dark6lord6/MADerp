# State Machine Implementation - Progress

**Date**: 2025-11-12  
**Status**: 🚧 Phase 1 Complete - Core state machine updated

---

## ✅ Phase 1 Complete - State Machine Core

### 1. New States (7 états)

```typescript
export type InterventionState = 
  | 'PENDING_ACCEPTANCE'  // ✅ Implemented
  | 'TRAVELING_TO_SITE'   // ✅ Implemented
  | 'ASSESSING'           // ✅ Implemented
  | 'DIAGNOSING'          // ✅ Implemented
  | 'REPAIRING'           // ✅ Implemented
  | 'FINALIZING'          // ✅ Implemented
  | 'TRAVELING_TO_BASE'   // ✅ Implemented
  | 'COMPLETED';          // ✅ Implemented
```

### 2. New Context Structure

**Timers par phase** ✅:
- `acceptanceStartTime` + `acceptanceDeadline` (10 min)
- `travelForthStartTime` + `travelForthDeadline` (estimé + tolérance)
- `assessmentStartTime` + `assessmentDeadline` (20 min)
- `diagnosticStartTime` + `diagnosticDeadline` (configurable)
- `repairStartTime` + `repairDeadline` (configurable)
- `finalizationStartTime` + `finalizationDeadline` (15 min)
- `travelBackStartTime` + `travelBackDeadline` (estimé + tolérance)

**Multi-problems tracking** ✅:
```typescript
problems?: ProblemCycle[];
```

### 3. New Transitions

```typescript
export type StateTransition = 
  | 'ACCEPT'                  // ✅ Implemented
  | 'REFUSE'                  // ✅ Implemented
  | 'START_TRAVEL_TO_SITE'    // ✅ Implemented
  | 'ARRIVE_AT_SITE'          // ✅ Implemented
  | 'COMPLETE_ASSESSMENT'     // ✅ Implemented
  | 'COMPLETE_DIAGNOSTIC'     // ✅ Implemented
  | 'COMPLETE_REPAIR'         // ✅ Implemented
  | 'COMPLETE_FINALIZATION'   // ✅ Implemented
  | 'START_TRAVEL_TO_BASE'    // ✅ Implemented
  | 'ARRIVE_AT_BASE'          // ✅ Implemented
  | 'REQUEST_EXTENSION';      // ✅ Implemented
```

### 4. Transition Logic

**✅ ACCEPT**: PENDING_ACCEPTANCE → TRAVELING_TO_SITE
- Marque acceptance comme complétée
- Pas de timer travel (démarre à START_TRAVEL_TO_SITE)

**✅ START_TRAVEL_TO_SITE**: Démarre timer travel
- `travelForthStartTime` = now
- `travelForthDeadline` = now + (estimé + tolérance)

**✅ ARRIVE_AT_SITE**: TRAVELING_TO_SITE → ASSESSING
- Timer assessment démarre immédiatement
- `assessmentDeadline` = now + 20 min

**✅ COMPLETE_ASSESSMENT**: ASSESSING → DIAGNOSING
- Vérifie deliverables assessment
- Timer diagnostic démarre immédiatement

**✅ COMPLETE_DIAGNOSTIC**: DIAGNOSING → REPAIRING
- Vérifie deliverables diagnostic
- Timer repair démarre immédiatement

**✅ COMPLETE_REPAIR**: REPAIRING → FINALIZING ou DIAGNOSING
- Si `problemResolved: true` → FINALIZING
- Si `problemResolved: false` → DIAGNOSING (nouveau cycle)

**✅ COMPLETE_FINALIZATION**: FINALIZING → TRAVELING_TO_BASE
- Vérifie deliverables finalization

**✅ START_TRAVEL_TO_BASE**: Démarre timer travel back
- `travelBackDeadline` = now + (estimé + tolérance)

**✅ ARRIVE_AT_BASE**: TRAVELING_TO_BASE → COMPLETED
- Intervention terminée

**✅ REQUEST_EXTENSION**: Prolonge deadline phase actuelle
- Ajoute X minutes à la deadline
- Ne change pas l'état

### 5. Initial Context

```typescript
createInitialContext(incidentId) → {
  state: 'PENDING_ACCEPTANCE',
  acceptanceStartTime: new Date(),
  acceptanceDeadline: new Date() + 10 min,
  deliverablesSubmitted: { all false },
  problems: []
}
```

---

## 📋 Phase 2 TODO - API & Database

### 1. Update API Accept Endpoint

**File**: `app/api/intervention/[id]/accept/route.ts`

**Changements**:
- Ne plus mettre `status: 'assigned'`
- Utiliser `status: 'pending_acceptance'`
- Initialiser contexte avec PENDING_ACCEPTANCE
- Ajouter acceptanceStartTime + deadline

### 2. Update API Transition Endpoint

**File**: `app/api/intervention/[id]/transition/route.ts`

**Changements**:
- Supporter toutes les nouvelles transitions
- Mapper états aux status incident:
  ```typescript
  PENDING_ACCEPTANCE → 'created'
  TRAVELING_TO_SITE → 'assigned'
  ASSESSING → 'in_progress'
  DIAGNOSING → 'in_progress'
  REPAIRING → 'in_progress'
  FINALIZING → 'in_progress'
  TRAVELING_TO_BASE → 'in_progress'
  COMPLETED → 'completed'
  ```

### 3. Update Incident Status Enum

**File**: `db/schema.ts`

**Option A** (garder simples):
```typescript
status: 'created' | 'assigned' | 'in_progress' | 'completed' | 'cancelled'
```

**Option B** (détaillés):
```typescript
status: 'pending_acceptance' | 'traveling_to_site' | 'assessing' | 'diagnosing' | 'repairing' | 'finalizing' | 'traveling_back' | 'completed' | 'cancelled'
```

**Recommandation**: Option A (plus simple, state machine dans stateContext)

### 4. Add InterventionType Configs

**File**: `db/schema.ts`

```typescript
export const interventionType = sqliteTable('intervention_type', {
  // ... existing fields
  
  // Assessment (fixe)
  assessmentMinutes: integer('assessment_minutes').notNull().default(15),
  assessmentToleranceMinutes: integer('assessment_tolerance_minutes').notNull().default(5),
  
  // Diagnostic (configurable)
  diagnosticMinutes: integer('diagnostic_minutes').notNull().default(30),
  diagnosticToleranceMinutes: integer('diagnostic_tolerance_minutes').notNull().default(10),
  
  // Repair (configurable)
  repairMinutes: integer('repair_minutes').notNull().default(45),
  repairToleranceMinutes: integer('repair_tolerance_minutes').notNull().default(15),
  
  // Finalization (fixe)
  finalizationMinutes: integer('finalization_minutes').notNull().default(15),
});
```

### 5. Update Seed Data

**File**: `db/seed.ts`

Ajouter les nouveaux champs diagnostic/repair minutes pour chaque type d'intervention.

---

## 📋 Phase 3 TODO - UI Components

### 1. Create Breadcrumb Component

**File**: `components/intervention/InterventionBreadcrumb.tsx`

**Props**:
```typescript
interface BreadcrumbProps {
  currentState: InterventionState;
  completedStates: InterventionState[];
  overduePhase?: boolean;
}
```

**Layout**:
- Desktop: Flow horizontal avec flèches
- Mobile: Compact avec dots + phase actuelle

### 2. Create Timer Components

**Files**:
- `components/intervention/PhaseTimer.tsx` (desktop)
- `components/intervention/PhaseTimerCompact.tsx` (mobile)

**Props**:
```typescript
interface PhaseTimerProps {
  phaseName: string;
  startTime: Date;
  deadlineTime: Date;
  currentTime: Date;
  isOverdue?: boolean;
}
```

**Features**:
- Update every 1 second
- Color based on progress (green → yellow → orange → red)
- Pulse animation when >90%

### 3. Create usePhaseTimer Hook

**File**: `lib/hooks/usePhaseTimer.ts`

```typescript
export function usePhaseTimer(
  startTime: Date | null,
  deadlineTime: Date | null
) {
  // Returns: elapsed, total, remaining, percentage, isOverdue
  // Updates every 1 second
}
```

### 4. Update InterventionView

**File**: `components/intervention/InterventionView.tsx`

**Changements**:
- Intégrer Breadcrumb (sticky)
- Intégrer Timer (sticky mobile, card desktop)
- Utiliser nouveau state machine
- Gérer nouvelles transitions

---

## 📋 Phase 4 TODO - Modals

### 1. Create Assessment Extended Modal

**File**: `components/modals/AssessmentExtendedModal.tsx`

**Content** (100% seulement):
```
┌──────────────────────────────────────┐
│ ⏰ Temps de Prise en Charge Écoulé   │
├──────────────────────────────────────┤
│ [🔍 Difficulté trouver équipement]  │
│ [🚧 Difficulté accéder au lieu]     │
│ [⏱️ Besoin +5 minutes]              │
│ [📝 Autre: _______________]         │
└──────────────────────────────────────┘
```

### 2. Update PoolProgressModal

**File**: `components/modals/PoolProgressModal.tsx`

**Changements**:
- Rendre contenu conditionnel au state
- Exception <30km pour travel (pas de 50%/90%)
- Différents messages selon phase:
  - TRAVELING_TO_SITE: "Comment se passe le voyage?"
  - ASSESSING: Utiliser AssessmentExtendedModal
  - DIAGNOSING: "Comment avance le diagnostic?"
  - REPAIRING: "Comment avance la réparation?"
  - FINALIZING: "Comment avance la finalisation?"
  - TRAVELING_TO_BASE: "Comment se passe le retour?"

### 3. Add "Autre" Option Everywhere

**Pattern**:
```tsx
<div>
  <label>
    <input type="radio" name="reason" value="option1" />
    Option 1
  </label>
  
  <label>
    <input type="radio" name="reason" value="option2" />
    Option 2
  </label>
  
  <label>
    <input type="radio" name="reason" value="autre" />
    Autre:
    <input type="text" placeholder="Préciser..." />
  </label>
</div>
```

---

## 📋 Phase 5 TODO - Hooks & Logic

### 1. Update useInterventionPrompts

**File**: `lib/hooks/useInterventionPrompts.ts`

**Changements**:
- Calculer progress par phase (pas seulement pool)
- Exception <30km pour travel
- Trigger modal assessment spécial à 100%
- Supporter toutes les phases

### 2. Create Phase Helper Functions

**File**: `lib/utils/phase-helpers.ts`

```typescript
export function getPhaseLabel(state: InterventionState): string {
  const labels: Record<InterventionState, string> = {
    PENDING_ACCEPTANCE: 'Acceptation',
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

export function getCompletedStates(
  currentState: InterventionState
): InterventionState[] {
  // Return array of completed states based on current
}

export function calculatePhaseProgress(
  startTime: Date,
  deadline: Date,
  currentTime: Date
): number {
  // Return 0-100 percentage
}
```

---

## 🧪 Testing Checklist

### State Machine
- [ ] Test toutes les transitions valides
- [ ] Test transitions invalides (doivent échouer)
- [ ] Test REQUEST_EXTENSION pour chaque phase
- [ ] Test COMPLETE_REPAIR avec problemResolved true/false
- [ ] Test createInitialContext

### API
- [ ] Test accept endpoint avec nouveau state
- [ ] Test transition endpoint avec nouvelles transitions
- [ ] Test deadline calculations
- [ ] Test extension requests

### UI
- [ ] Test breadcrumb sur desktop
- [ ] Test breadcrumb sur mobile
- [ ] Test timer updates (every 1s)
- [ ] Test color transitions
- [ ] Test responsive layouts

### Modals
- [ ] Test assessment extended modal
- [ ] Test pool progress modal conditionnel
- [ ] Test "Autre" option
- [ ] Test exception <30km pour travel

---

## 📊 Code Stats

**Files Modified**: 1
- `lib/services/intervention-state-machine.ts` (~300 lines changed)

**Lines Added**: ~350
**Lines Removed**: ~150
**Net Change**: +200 lines

---

## 🚀 Next Steps

1. **Immediate** (blocker pour tout le reste):
   - Update API endpoints (accept, transition)
   - Update incident status mapping

2. **High Priority** (needed for UI):
   - Create Breadcrumb component
   - Create Timer components
   - Create usePhaseTimer hook

3. **Medium Priority** (enhanced UX):
   - Create AssessmentExtendedModal
   - Update PoolProgressModal conditional content
   - Add "Autre" option to all modals

4. **Nice to Have** (polish):
   - Phase helper functions
   - Analytics per phase
   - Performance optimizations

---

## ✅ Status: Phase 1 Complete

State machine core is updated with:
- ✅ 7 new states
- ✅ 11 new transitions
- ✅ Timer per phase in context
- ✅ Multi-problems support
- ✅ Extension request support

**Ready for Phase 2: API & Database updates!** 🚀
