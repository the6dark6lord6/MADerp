# Phase 3 - UI Components Progress

**Date**: 2025-11-12
**Status**: 🚧 In Progress

---

## ✅ Components Created

### 1. InterventionBreadcrumb ✅

**File**: `components/intervention/InterventionBreadcrumb.tsx` (130 lines)

**Features**:
- Desktop: Horizontal flow with arrows
- Mobile: Compact with dots + current phase
- Visual states: completed (✓), active (●), overdue (⚠️), pending (○)
- Color coded: green, blue, red, gray
- Responsive layout

**Props**:
```typescript
currentState: InterventionState
completedStates: InterventionState[]
overduePhase?: boolean
```

**Desktop Layout**:
```
[✓] Acceptation → [✓] Déplacement → [●] Assessment → [ ] Diagnostic → ...
```

**Mobile Layout**:
```
3/7 Prise en charge
●●●○○○○
```

### 2. PhaseTimer ✅

**File**: `components/intervention/PhaseTimer.tsx` (100 lines)

**Features**:
- Large card display (desktop)
- Progress bar with color transitions
- Elapsed / Total / Remaining time
- Percentage display
- Pulse animation when >90%
- Overdue warning badge

**Props**:
```typescript
phaseName: string
startTime: Date
deadlineTime: Date
elapsedMinutes: number
totalMinutes: number
remainingMinutes: number
percentage: number
isOverdue: boolean
```

**Layout**:
```
┌────────────────────────────────┐
│ ⏱️ Prise en charge             │
│                                │
│ [████████████░░░░]  60%       │
│                                │
│ 12 / 20 min    Reste: 8 min   │
└────────────────────────────────┘
```

### 3. PhaseTimerCompact ✅

**File**: `components/intervention/PhaseTimerCompact.tsx` (80 lines)

**Features**:
- Compact mobile sticky header
- Mini progress bar
- Condensed time display
- Same color system

**Layout**:
```
┌──────────────────────────────┐
│ ⏱️ 12/20 min [60%] ████░░░   │
└──────────────────────────────┘
```

### 4. usePhaseTimer Hook ✅

**File**: `lib/hooks/usePhaseTimer.ts` (70 lines)

**Features**:
- Updates every 1 second
- Calculates all timer values
- Detects overdue
- Null-safe (returns zeros if no timer)

**Returns**:
```typescript
{
  elapsedMinutes: number
  totalMinutes: number
  remainingMinutes: number
  percentage: number
  isOverdue: boolean
  isActive: boolean
}
```

**Usage**:
```typescript
const timer = usePhaseTimer(startTime, deadlineTime);
// Auto-updates every second
```

### 5. Phase Helpers Extended ✅

**File**: `lib/utils/phase-helpers.ts`

**New function added**:
```typescript
getActiveTimer(state, context) → {
  startTime: Date | null
  deadlineTime: Date | null
  phaseName: string
} | null
```

Extracts the correct timer based on current state.

---

## 📋 Next Steps

### Integrate Components in InterventionView

**File**: `components/intervention/InterventionView.tsx`

**Changes needed**:
```tsx
import { InterventionBreadcrumb } from './InterventionBreadcrumb';
import { PhaseTimer } from './PhaseTimer';
import { PhaseTimerCompact } from './PhaseTimerCompact';
import { usePhaseTimer } from '@/lib/hooks/usePhaseTimer';
import { getActiveTimer, getCompletedStates } from '@/lib/utils/phase-helpers';

function InterventionViewContent({ incidentId, techId }) {
  const { state, context } = useIntervention({ incidentId, techId });
  
  // Get active timer for current phase
  const activeTimer = getActiveTimer(state, context);
  
  // Real-time timer updates
  const timer = usePhaseTimer(
    activeTimer?.startTime || null,
    activeTimer?.deadlineTime || null
  );
  
  // Completed states for breadcrumb
  const completedStates = getCompletedStates(state);
  
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white border-b">
        <InterventionHeader />
      </div>
      
      {/* Breadcrumb - Sticky */}
      <div className="sticky top-[64px] z-20">
        <InterventionBreadcrumb
          currentState={state}
          completedStates={completedStates}
          overduePhase={timer.isOverdue}
        />
      </div>
      
      {/* Timer Compact - Sticky (mobile only) */}
      {timer.isActive && (
        <div className="md:hidden sticky top-[120px] z-10">
          <PhaseTimerCompact
            phaseName={activeTimer?.phaseName || ''}
            elapsedMinutes={timer.elapsedMinutes}
            totalMinutes={timer.totalMinutes}
            remainingMinutes={timer.remainingMinutes}
            percentage={timer.percentage}
            isOverdue={timer.isOverdue}
          />
        </div>
      )}
      
      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Timer Card - Desktop only */}
        {timer.isActive && (
          <div className="hidden md:block">
            <PhaseTimer
              phaseName={activeTimer?.phaseName || ''}
              startTime={activeTimer?.startTime!}
              deadlineTime={activeTimer?.deadlineTime!}
              elapsedMinutes={timer.elapsedMinutes}
              totalMinutes={timer.totalMinutes}
              remainingMinutes={timer.remainingMinutes}
              percentage={timer.percentage}
              isOverdue={timer.isOverdue}
            />
          </div>
        )}
        
        {/* Rest of intervention content */}
        ...
      </div>
    </div>
  );
}
```

---

## 🧪 Testing Checklist

### Breadcrumb
- [ ] Desktop: All 7 phases visible
- [ ] Desktop: Arrows between phases
- [ ] Desktop: Completed phases show ✓
- [ ] Desktop: Active phase highlighted
- [ ] Desktop: Overdue shows ⚠️
- [ ] Mobile: Shows "3/7 Prise en charge"
- [ ] Mobile: Dots show progress
- [ ] Mobile: Overdue badge visible

### Timer Desktop
- [ ] Phase name displays correctly
- [ ] Progress bar fills correctly
- [ ] Color transitions: green → yellow → orange → red
- [ ] Elapsed / Total shows correct values
- [ ] Remaining time calculates correctly
- [ ] Overdue shows "+X min"
- [ ] Pulse animation at >90%

### Timer Mobile
- [ ] Compact display fits in sticky header
- [ ] Mini progress bar visible
- [ ] Time format readable
- [ ] Percentage visible
- [ ] Overdue warning clear

### Hook
- [ ] Updates every 1 second
- [ ] Calculations accurate
- [ ] Handles null/undefined gracefully
- [ ] isOverdue detects correctly
- [ ] No memory leaks (cleanup on unmount)

### Integration
- [ ] Sticky positioning works
- [ ] Z-index layering correct
- [ ] Responsive breakpoints (md:)
- [ ] No layout shift
- [ ] Smooth updates

---

## 📱 Mobile Sticky Layout

```
┌──────────────────────────────┐
│ Header                       │ ← z-30, top-0
├──────────────────────────────┤
│ 3/7 Prise en charge          │ ← z-20, top-[64px]
│ ●●●○○○○                      │
├──────────────────────────────┤
│ ⏱️ 12/20 min [60%] ████░░░   │ ← z-10, top-[120px]
├──────────────────────────────┤
│                              │
│ Scrollable Content           │
│                              │
└──────────────────────────────┘
```

**Advantages**:
- Timer always visible (motivation)
- Progress always visible (orientation)
- Doesn't block content
- Clean visual hierarchy

---

## 🎨 Color System

### Timer Progress Bar

**0-50% (Green)**:
```
bg-green-500
[████████████░░░░░░░░]
"Temps suffisant"
```

**50-90% (Yellow)**:
```
bg-yellow-500
[████████████████░░░░]
"Attention - Dépêche-toi"
```

**90-100% (Orange)**:
```
bg-orange-500 + animate-pulse
[██████████████████░░]
"Urgence - Presque écoulé"
```

**100%+ (Red)**:
```
bg-red-500 + animate-pulse
[████████████████████]
"Dépassement"
```

---

## ✅ Status: Phase 3 Core Complete

**What's done**:
- ✅ InterventionBreadcrumb (desktop + mobile)
- ✅ PhaseTimer (desktop)
- ✅ PhaseTimerCompact (mobile)
- ✅ usePhaseTimer hook
- ✅ getActiveTimer helper

**What remains**:
- [ ] Integrate in InterventionView
- [ ] Test responsive layouts
- [ ] Verify timer updates
- [ ] Polish animations

**Estimated time to complete integration**: 30-60 minutes

**Ready to integrate!** 🎨
