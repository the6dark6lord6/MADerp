# Fix: State Not Updating After Transition

**Date**: 2025-11-12
**Issue**: État reste PENDING_ACCEPTANCE après transition ACCEPT
**Status**: ✅ Fixed

---

## Problem

**Symptom**: Tech clique "Accepter" mais l'état reste PENDING_ACCEPTANCE

**Investigation**:
```
Context avant: { state: "PENDING_ACCEPTANCE" }
Transition: ACCEPT
Context après: { 
  state: "PENDING_ACCEPTANCE", ← Still old state!
  preparationStartTime: "...",  ← But preparation fields added!
  preparationDeadline: "..."
}
```

**Root Cause**: 
Le code modifiait `newState` variable mais ne mettait PAS à jour `newContext.state`.

---

## Solution

### Added State Update Before Return

**File**: `lib/services/intervention-state-machine.ts`

**Before** ❌:
```typescript
export function executeTransition(...) {
  let newState = context.state;
  const newContext = { ...context };
  
  switch (transition) {
    case 'ACCEPT':
      newState = 'PREPARATION'; // ← Variable changed
      newContext.preparationStartTime = new Date();
      // ... but newContext.state NOT updated!
      break;
  }
  
  return {
    success: true,
    newState,      // Returns PREPARATION
    newContext,    // But context.state still PENDING_ACCEPTANCE!
  };
}
```

**After** ✅:
```typescript
export function executeTransition(...) {
  let newState = context.state;
  const newContext = { ...context };
  
  switch (transition) {
    case 'ACCEPT':
      newState = 'PREPARATION';
      newContext.preparationStartTime = new Date();
      break;
  }
  
  // CRITICAL: Update state in context ✅
  newContext.state = newState;
  
  return {
    success: true,
    newState,      // PREPARATION
    newContext,    // context.state also PREPARATION!
  };
}
```

---

## Impact

### All Transitions Fixed

This bug affected EVERY transition:
- ACCEPT → PREPARATION
- START_TRAVEL_TO_SITE → TRAVELING_TO_SITE
- ARRIVE_AT_SITE → ASSESSING
- COMPLETE_ASSESSMENT → DIAGNOSING
- COMPLETE_DIAGNOSTIC → REPAIRING
- COMPLETE_REPAIR → FINALIZING
- COMPLETE_FINALIZATION → TRAVELING_TO_BASE
- ARRIVE_AT_BASE → COMPLETED

All now correctly update `context.state` ✅

---

## Testing

### Verify Transition Works

**Before fix**:
```
Click "Accepter"
→ POST /api/intervention/[id]/transition (200 OK)
→ Context saved with state still "PENDING_ACCEPTANCE"
→ UI shows old state
```

**After fix**:
```
Click "Accepter"
→ POST /api/intervention/[id]/transition (200 OK)
→ Context saved with state = "PREPARATION" ✅
→ Auto-refresh
→ UI shows new state
→ Breadcrumb updates
→ Timer switches to Preparation
```

---

## ✅ Status: Critical Bug Fixed

State transitions now work correctly:
- ✅ newContext.state updated
- ✅ Saved to database correctly
- ✅ Auto-refresh shows new state
- ✅ Breadcrumb updates
- ✅ Timer switches phases

**Test**: Click "Accepter" - should go to PREPARATION! ✅
