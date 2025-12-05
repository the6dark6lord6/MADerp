# Phase 2A - API Updates Complete

**Date**: 2025-11-12  
**Status**: ✅ Core Complete - Database schema updated

---

## ✅ Accomplishments

### 1. Phase Helpers Created ✅

**File**: `lib/utils/phase-helpers.ts` (200+ lines)

**Functions**:
```typescript
getPhaseLabel(state) → "Diagnostic", "Réparation", etc.
getPhaseIcon(state) → 🔍, 🔧, etc.
getCompletedStates(currentState) → Array of completed states
mapStateToStatus(state) → 'created', 'assigned', 'in_progress', etc.
calculatePhaseProgress(start, deadline, now) → 0-100%
isPhaseOverdue(deadline) → boolean
getTimeRemaining(deadline) → minutes
getTimeElapsed(start) → minutes
isShortTravel(distanceKm) → <30km exception
getProgressColor(percentage) → 'green'|'yellow'|'orange'|'red'
getProgressColorClasses(percentage) → Tailwind classes
```

### 2. Accept Endpoint Updated ✅

**File**: `app/api/intervention/[id]/accept/route.ts`

**Changes**:
```typescript
// Before
status: 'assigned'
state: 'TRAVELING'

// After  
status: 'created' // Reste created jusqu'à ACCEPT transition
state: 'PENDING_ACCEPTANCE' // 10 min timer démarre
eventType: 'TECH_ASSIGNED' // Pas encore accepté
```

**Logic**:
1. Tech gets assigned to incident
2. State machine initialized at PENDING_ACCEPTANCE
3. 10 minute timer starts
4. Status remains 'created' until actual acceptance
5. Tech must then execute ACCEPT transition

### 3. Transition Endpoint Updated ✅

**File**: `app/api/intervention/[id]/transition/route.ts`

**Changes**:
- Import `mapStateToStatus` from phase-helpers
- Updated `mapTransitionToEventType`:
  ```typescript
  'ACCEPT': 'STATUS_CHANGED'
  'REFUSE': 'STATUS_CHANGED'
  'START_TRAVEL_TO_SITE': 'PUNCH_IN'
  'ARRIVE_AT_SITE': 'PUNCH_IN'
  'COMPLETE_ASSESSMENT': 'DELIVERABLE_SUBMITTED'
  'COMPLETE_DIAGNOSTIC': 'DELIVERABLE_SUBMITTED'
  'COMPLETE_REPAIR': 'DELIVERABLE_SUBMITTED'
  'COMPLETE_FINALIZATION': 'DELIVERABLE_SUBMITTED'
  'START_TRAVEL_TO_BASE': 'PUNCH_OUT'
  'ARRIVE_AT_BASE': 'STATUS_CHANGED'
  'REQUEST_EXTENSION': 'APPROVAL_REQUESTED'
  ```

- Updated `mapTransitionToPunchType`:
  ```typescript
  'START_TRAVEL_TO_SITE': 'DEPLACEMENT_VERS_INTERVENTION'
  'ARRIVE_AT_SITE': 'ARRIVEE_INTERVENTION'
  'START_TRAVEL_TO_BASE': 'DEPLACEMENT_VERS_INTERVENTION'
  ```

### 4. Database Schema Updated ✅

**File**: `db/schema.ts`

**intervention_type table - New columns**:
```typescript
// Assessment (fixe)
assessmentMinutes: 15
assessmentToleranceMinutes: 5

// Diagnostic (configurable)
diagnosticMinutes: 30
diagnosticToleranceMinutes: 10

// Repair (configurable)
repairMinutes: 45
repairToleranceMinutes: 15

// Finalization (fixe)
finalizationMinutes: 15

// Legacy (kept for backward compatibility)
arrivalDocMinutes: 15
arrivalDocToleranceMinutes: 5
diagnosticRepairPoolMinutes: 60
```

**Columns added to database**: ✅
- assessment_minutes
- assessment_tolerance_minutes
- diagnostic_minutes
- diagnostic_tolerance_minutes
- repair_minutes
- repair_tolerance_minutes

**Script created**: `scripts/add-intervention-type-columns.ts`

---

## 📊 New Flow with APIs

### Incident Creation → Assignment

```
1. Dispatcher creates incident
   POST /api/incidents
   → incident.status = 'created'
   → incident.stateContext = null

2. Dispatcher assigns tech
   POST /api/intervention/[id]/accept
   Body: { techId }
   
   → incident.assignedTechId = techId
   → incident.status = 'created' (still)
   → incident.stateContext = {
       state: 'PENDING_ACCEPTANCE',
       acceptanceStartTime: now,
       acceptanceDeadline: now + 10 min
     }
   → Event: 'TECH_ASSIGNED'
```

### Tech Acceptance

```
3. Tech clicks "Accepter"
   POST /api/intervention/[id]/transition
   Body: { transition: 'ACCEPT', userId: techId }
   
   → incident.status = 'assigned'
   → incident.stateContext.state = 'TRAVELING_TO_SITE'
   → incident.stateContext.deliverablesSubmitted.acceptance = true
   → Event: 'STATUS_CHANGED'
```

### Geofence Exit (Start Travel)

```
4. Tech leaves service point geofence
   POST /api/intervention/[id]/transition
   Body: { 
     transition: 'START_TRAVEL_TO_SITE',
     payload: {
       estimatedMinutes: 45,
       toleranceMinutes: 15,
       distanceKm: 50
     }
   }
   
   → incident.stateContext.travelForthStartTime = now
   → incident.stateContext.travelForthDeadline = now + 60 min
   → incident.stateContext.travelForthDistanceKm = 50
   → Event: 'PUNCH_IN'
   → PunchClock: 'DEPLACEMENT_VERS_INTERVENTION'
```

### Geofence Enter Site

```
5. Tech enters site geofence
   POST /api/intervention/[id]/transition
   Body: {
     transition: 'ARRIVE_AT_SITE',
     payload: {
       assessmentMinutes: 15,
       toleranceMinutes: 5
     }
   }
   
   → incident.status = 'in_progress'
   → incident.stateContext.state = 'ASSESSING'
   → incident.stateContext.assessmentStartTime = now
   → incident.stateContext.assessmentDeadline = now + 20 min
   → Event: 'PUNCH_IN'
   → PunchClock: 'ARRIVEE_INTERVENTION'
```

### Assessment Complete

```
6. Tech submits assessment photos
   POST /api/intervention/[id]/transition
   Body: {
     transition: 'COMPLETE_ASSESSMENT',
     payload: {
       diagnosticMinutes: 30,
       toleranceMinutes: 10
     }
   }
   
   → incident.stateContext.state = 'DIAGNOSING'
   → incident.stateContext.diagnosticStartTime = now
   → incident.stateContext.diagnosticDeadline = now + 40 min
   → incident.stateContext.deliverablesSubmitted.assessment = true
   → Event: 'DELIVERABLE_SUBMITTED'
```

### And so on...

Each transition follows same pattern:
- Validates current state
- Updates context (timers, deadlines, deliverables)
- Updates incident status if needed
- Creates appropriate events
- Creates punch clock entries if needed

---

## 🧪 Testing

### Manual API Testing

```bash
# 1. Assign tech
curl -X POST http://localhost:3000/api/intervention/NBWT-KylfjowDgwjuz8mA/accept \
  -H "Content-Type: application/json" \
  -d '{"techId":"hCWtNwZKAK9LstDu3HycMNPS15a5Og7c"}'

# Expected: state = PENDING_ACCEPTANCE, 10 min timer

# 2. Tech accepts
curl -X POST http://localhost:3000/api/intervention/NBWT-KylfjowDgwjuz8mA/transition \
  -H "Content-Type: application/json" \
  -d '{"transition":"ACCEPT","userId":"hCWtNwZKAK9LstDu3HycMNPS15a5Og7c"}'

# Expected: state = TRAVELING_TO_SITE

# 3. Start travel
curl -X POST http://localhost:3000/api/intervention/NBWT-KylfjowDgwjuz8mA/transition \
  -H "Content-Type: application/json" \
  -d '{
    "transition":"START_TRAVEL_TO_SITE",
    "userId":"hCWtNwZKAK9LstDu3HycMNPS15a5Og7c",
    "payload":{"estimatedMinutes":45,"toleranceMinutes":15,"distanceKm":50}
  }'

# Expected: travelForthStartTime set, deadline calculated

# 4. Arrive at site
curl -X POST http://localhost:3000/api/intervention/NBWT-KylfjowDgwjuz8mA/transition \
  -H "Content-Type: application/json" \
  -d '{
    "transition":"ARRIVE_AT_SITE",
    "userId":"hCWtNwZKAK9LstDu3HycMNPS15a5Og7c",
    "payload":{"assessmentMinutes":15,"toleranceMinutes":5}
  }'

# Expected: state = ASSESSING, assessmentDeadline set
```

### Automated Tests Needed

- [ ] Test all 11 transitions
- [ ] Test invalid transitions (should fail)
- [ ] Test REQUEST_EXTENSION for each phase
- [ ] Test COMPLETE_REPAIR with problemResolved true/false
- [ ] Test deadline calculations
- [ ] Test event creation
- [ ] Test punch clock creation

---

## ⚠️ Known Issues

### Database Push Error

**Issue**: `drizzle-kit push` fails with foreign key constraint error

**Cause**: Drizzle trying to rebuild tables with existing data

**Workaround**: Columns manually added with script

**Solution**: For production, use migrations properly:
1. Generate migration: `npm run db:generate`
2. Review migration SQL
3. Apply manually or with migration tool
4. Then `db:push` for sync

**Not blocking**: Columns are added, schema is functional

---

## 📋 Phase 2B TODO (Database Seeds)

### Update Seed Data

**File**: `db/seed.ts`

**Changes needed**:
```typescript
// Update existing intervention types with new fields
await db.update(interventionType)
  .set({
    assessmentMinutes: 15,
    assessmentToleranceMinutes: 5,
    diagnosticMinutes: 30,
    diagnosticToleranceMinutes: 10,
    repairMinutes: 45,
    repairToleranceMinutes: 15,
    finalizationMinutes: 15,
  })
  .where(...);

// Or create new types with all fields
await db.insert(interventionType).values({
  id: 'alternateur-defectueux',
  name: 'Alternateur défectueux',
  
  // Assessment (same for all)
  assessmentMinutes: 15,
  assessmentToleranceMinutes: 5,
  
  // Diagnostic (faster for this type)
  diagnosticMinutes: 20,
  diagnosticToleranceMinutes: 5,
  
  // Repair (standard)
  repairMinutes: 45,
  repairToleranceMinutes: 15,
  
  // Finalization (same for all)
  finalizationMinutes: 15,
  
  // ... other fields
});
```

### Intervention Type Configs by Type

**Examples**:

**Simple repairs** (ex: Batterie morte):
- Diagnostic: 15 min + 5 tolerance
- Repair: 30 min + 10 tolerance

**Standard repairs** (ex: Alternateur):
- Diagnostic: 30 min + 10 tolerance
- Repair: 45 min + 15 tolerance

**Complex repairs** (ex: Transmission):
- Diagnostic: 45 min + 15 tolerance
- Repair: 90 min + 30 tolerance

**Emergency/Critical** (ex: Freins défectueux):
- Diagnostic: 20 min + 5 tolerance (urgent)
- Repair: 60 min + 15 tolerance

---

## ✅ Phase 2A Status: Core Complete

**What's done**:
- ✅ Phase helpers created (11 functions)
- ✅ Accept endpoint updated
- ✅ Transition endpoint updated (event/punch types)
- ✅ Database schema extended (6 new columns)
- ✅ Columns added to database
- ✅ Script for manual column addition

**What remains** (Phase 2B):
- [ ] Seed data updates
- [ ] Test all API transitions
- [ ] Admin UI for configuring diagnostic/repair times

**Blocking issues**: None

**Ready for**: Phase 3 (UI Components) 🎨

---

## 📈 Progress Summary

**Phase 1**: State Machine Core ✅ Complete
**Phase 2A**: API Updates ✅ Core Complete  
**Phase 2B**: Database Seeds ⏳ Next (30 min)
**Phase 3**: UI Components ⏳ Ready to start (3-4h)
**Phase 4**: Modals ⏳ Waiting (2-3h)
**Phase 5**: Hooks ⏳ Waiting (1-2h)

**Total remaining estimated**: ~7-10 hours

**Let's continue to Phase 3 - UI Components!** 🚀
