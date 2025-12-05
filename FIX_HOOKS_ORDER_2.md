# Fix: React Hooks Order Error

**Date**: 2025-11-12
**Issue**: "React has detected a change in the order of Hooks"
**Status**: ✅ Fixed

---

## Problem

**Error**: Hooks order violation - `usePhaseTimer` called after conditional returns

**Rule**: ALL hooks must be called at the top of the component, BEFORE any conditional returns.

---

## Solution

### Moved Hooks to Top

**Before** ❌:
```typescript
function InterventionViewContent() {
  const { state, context } = useIntervention();
  const { incident } = useIncidentData();
  // ... other hooks
  
  if (loading) return <Loading />; // ← Return here
  if (error) return <Error />;     // ← Return here
  
  // ❌ HOOKS AFTER RETURNS - WRONG!
  const activeTimer = getActiveTimer(state, context);
  const timer = usePhaseTimer(startTime, deadline);
  const completedStates = getCompletedStates(state);
  
  return <div>...</div>;
}
```

**After** ✅:
```typescript
function InterventionViewContent() {
  const { state, context } = useIntervention();
  const { incident } = useIncidentData();
  // ... other hooks
  
  // ✅ ALL HOOKS AT TOP - CORRECT!
  const activeTimer = getActiveTimer(state, context);
  const timer = usePhaseTimer(startTime, deadline);
  const completedStates = getCompletedStates(state); // Not a hook
  
  if (loading) return <Loading />; // ← Returns AFTER hooks
  if (error) return <Error />;
  
  return <div>...</div>;
}
```

---

## Fixed Code

**File**: `components/intervention/InterventionView.tsx`

**Hooks order**:
1. useModal
2. useIntervention
3. useIncidentData
4. useGeofenceDetection
5. **usePhaseTimer** ← Moved here (before returns)
6. useInterventionPrompts
7. useEffect (prompts)
8. ... all other hooks

**Non-hooks after hooks**:
- getActiveTimer() - Just a function call
- getCompletedStates() - Just a function call

---

## ✅ Status: Fixed

Hooks are now in correct order. Component should render without errors.

**Test**: Refresh page and check for React errors in console.
