# Auto-Refresh After Transitions

**Date**: 2025-11-12
**Feature**: Automatic data refresh after every state transition
**Status**: ✅ Implemented

---

## Problem

After executing a transition (accept, arrive, complete diagnostic, etc.), the UI didn't update automatically. User had to manually refresh the page.

**Example**:
```
1. Tech clicks "Accepter"
2. Transition ACCEPT succeeds
3. UI still shows old state (PENDING_ACCEPTANCE)
4. User must F5 to see new state (TRAVELING_TO_SITE)
```

---

## Solution

### Auto-Refresh After Every Transition

**File**: `lib/hooks/useIntervention.ts`

**Added**:
1. Combined `refresh()` function
2. Wrapper `executeTransitionWithRefresh()`
3. Auto-refresh exposed to components

**Code**:
```typescript
// Combined refresh function
const refresh = async () => {
  await Promise.all([
    refreshState(),      // Refresh state machine context
    refreshIterations(), // Refresh diagnostic/repair iterations
  ]);
};

// Wrapper pour executeTransition avec auto-refresh
const executeTransitionWithRefresh = async (
  transition: any,
  payload?: any,
  userId?: string
) => {
  const result = await executeTransition(transition, payload, userId);
  // Auto-refresh après transition ✅
  await refresh();
  return result;
};

return {
  executeTransition: executeTransitionWithRefresh, // Now auto-refreshes
  refresh, // Manual refresh if needed
  // ... rest
};
```

---

## Flow After Transition

### Before ❌
```
1. User action (click "Accepter")
2. executeTransition('ACCEPT')
3. API call succeeds
4. UI unchanged
5. User must F5 manually
```

### After ✅
```
1. User action (click "Accepter")
2. executeTransitionWithRefresh('ACCEPT')
3. API call succeeds
4. Auto-refresh triggered ✨
5. UI updates automatically
6. Breadcrumb shows new state
7. Timer shows new phase
```

---

## What Gets Refreshed

### State Machine Context
```typescript
refreshState() fetches:
  - Current state (PENDING_ACCEPTANCE, TRAVELING_TO_SITE, etc.)
  - Context (timers, deadlines, deliverables)
  - Pool progress
  - Time remaining
```

### Iterations
```typescript
refreshIterations() fetches:
  - All diagnostic/repair iterations
  - Latest iteration
  - Outcome counts
  - Total duration
```

### Combined
```typescript
refresh() calls both in parallel:
  await Promise.all([refreshState(), refreshIterations()])
```

---

## Impact on User Experience

### Immediate Visual Feedback

**Scenario: Tech Accepts Intervention**
```
1. Click "Accepter" button
2. Button shows "⏳ Acceptation..."
3. Transition executes
4. Auto-refresh ✨
5. Breadcrumb updates:
   [✓] Acceptation → [●] Déplacement
6. Timer updates to new phase
7. Modal closes
8. User sees updated state instantly
```

**Scenario: Tech Arrives at Site**
```
1. Geofence enter detected
2. Transition ARRIVE_AT_SITE
3. Auto-refresh ✨
4. Breadcrumb updates:
   [✓] ... → [●] Prise en charge
5. Timer switches to Assessment (20 min)
6. ArrivalModal opens
7. User knows immediately where they are
```

**Scenario: Tech Completes Diagnostic**
```
1. Submit diagnostic video
2. Transition COMPLETE_DIAGNOSTIC
3. Auto-refresh ✨
4. State changes: DIAGNOSING → REPAIRING
5. Timer switches to Repair phase
6. RepairModal opens automatically
7. Seamless flow
```

---

## Existing Auto-Refresh

### 30-Second Polling (Already Implemented)

**File**: `lib/hooks/useInterventionState.ts`

```typescript
// Auto-refresh state every 30 seconds
useEffect(() => {
  fetchState();
  const interval = setInterval(fetchState, 30000); // 30s
  return () => clearInterval(interval);
}, [fetchState]);
```

**Purpose**: Keep UI in sync even if user doesn't interact

**Use cases**:
- Dispatcher changes something
- Automatic geofence detection on server
- Other tech updates (multi-tech scenarios)
- Time-based triggers

### Combined Approach

**Immediate refresh** after user actions:
- executeTransition() → refresh()

**Background polling** for external changes:
- Every 30 seconds → fetchState()

**Result**: UI always up-to-date! ✅

---

## Testing

### Test Auto-Refresh

**Test 1: Accept Transition**
```
1. Open intervention in PENDING_ACCEPTANCE
2. Click "Accepter" in modal
3. Observe (no F5 needed):
   - Breadcrumb should update to show [✓] Acceptation
   - Next phase should become active [●]
   - Timer should switch to new phase
```

**Test 2: Complete Assessment**
```
1. In ASSESSING state
2. Take 4 photos
3. Click "Soumettre"
4. Observe (no F5 needed):
   - State changes to DIAGNOSING
   - Timer switches to Diagnostic phase
   - Breadcrumb updates
```

**Test 3: Background Polling**
```
1. Open intervention
2. Wait 30 seconds without interaction
3. Observe:
   - State re-fetched from server
   - UI updates if anything changed
```

---

## Benefits

### 1. No Manual Refresh Needed
User never has to press F5. Everything updates automatically.

### 2. Instant Visual Feedback
User sees result of their action immediately.

### 3. Always in Sync
30-second polling ensures UI never drifts from server state.

### 4. Better UX
Smooth transitions between phases feel natural and professional.

### 5. Less Confusion
No "stale state" where UI shows old data.

---

## Performance Considerations

### Refresh Cost
```
refresh() calls:
  - GET /api/intervention/[id]/state (~50ms)
  - GET /api/intervention/[id]/iteration (~50ms)
  
Total: ~100ms per refresh
```

**Acceptable** because:
- Only happens after user actions (not constant)
- Parallel requests (Promise.all)
- Fast API responses
- No heavy computation

### Background Polling Cost
```
Every 30 seconds:
  - GET /api/intervention/[id]/state (~50ms)
  
Total: 2 requests/minute
```

**Very light** - negligible impact.

---

## ✅ Status: Implemented

Auto-refresh is now active:
- ✅ After every transition
- ✅ Every 30 seconds (background)
- ✅ Combined state + iterations
- ✅ Parallel requests (fast)

**Test it**: Execute any transition and watch the UI update automatically! 🎉
