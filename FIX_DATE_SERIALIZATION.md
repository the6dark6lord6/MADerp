# Fix: Date Serialization Error

**Date**: 2025-11-12
**Issue**: `startTime.getTime is not a function`
**Status**: ✅ Fixed

---

## Problem

**Error**: `startTime.getTime is not a function`

**Cause**: Dates from API are JSON serialized as ISO strings, not Date objects.

```typescript
// API returns:
{
  acceptanceStartTime: "2025-11-12T17:35:00.000Z" // String!
}

// Code expects:
{
  acceptanceStartTime: Date // Object!
}
```

---

## Solution

### Added Date Conversion Helper

**File**: `lib/utils/phase-helpers.ts`

```typescript
function toDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'string') return new Date(value);
  return null;
}
```

### Updated getActiveTimer

**Before** ❌:
```typescript
return {
  startTime: context?.acceptanceStartTime || null, // String!
  deadlineTime: context?.acceptanceDeadline || null,
  phaseName: 'Acceptation',
};
```

**After** ✅:
```typescript
return {
  startTime: toDate(context?.acceptanceStartTime), // Date!
  deadlineTime: toDate(context?.acceptanceDeadline),
  phaseName: 'Acceptation',
};
```

Applied to all phases:
- PENDING_ACCEPTANCE ✅
- TRAVELING_TO_SITE ✅
- ASSESSING ✅
- DIAGNOSING ✅
- REPAIRING ✅
- FINALIZING ✅
- TRAVELING_TO_BASE ✅

---

## ✅ Status: Fixed

Date conversion now handles JSON serialization properly.

**Test**: Refresh page - timer should work now!
