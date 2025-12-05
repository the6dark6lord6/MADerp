# UI Timer & Breadcrumb - Specification

**Date**: 2025-11-12
**Purpose**: Visual timer + breadcrumb pour orientation et urgence
**Status**: 📋 Specification - Ready for Implementation

---

## 🎯 Objectifs

1. **Orientation**: Tech sait toujours où il en est dans le flow
2. **Urgence**: Timer visuel crée sentiment d'urgence (Hot Potato)
3. **Transparence**: Phases visibles = pas de surprises
4. **Motivation**: Progression visible = sentiment d'accomplissement

---

## 📍 Breadcrumb Component

### Desktop Layout

```
┌────────────────────────────────────────────────────────────────────┐
│ [✓] Acceptation → [✓] Déplacement → [●] Prise en charge →         │
│     [ ] Diagnostic → [ ] Réparation → [ ] Finalisation → [ ] Retour│
└────────────────────────────────────────────────────────────────────┘
```

### Mobile Layout (Compact)

```
┌──────────────────────────────────┐
│ 3/7 Prise en charge              │
│ ●●●○○○○                          │
└──────────────────────────────────┘
```

### States

**Phases**:
1. ✓ Acceptation (complétée)
2. ✓ Déplacement (complétée)
3. ● Prise en charge (active)
4. ○ Diagnostic (à venir)
5. ○ Réparation (à venir)
6. ○ Finalisation (à venir)
7. ○ Retour (à venir)

**Visual States**:
- **Complétée** ✓: Vert, checkmark
- **Active** ●: Bleu, pulsing
- **À venir** ○: Gris, hollow
- **En retard** ⚠️: Rouge, warning icon

### Component API

```tsx
interface BreadcrumbProps {
  currentState: InterventionState;
  completedStates: InterventionState[];
  overduePhase?: boolean; // Si phase actuelle en retard
}

<InterventionBreadcrumb
  currentState="ASSESSING"
  completedStates={['PENDING_ACCEPTANCE', 'TRAVELING_TO_SITE']}
  overduePhase={false}
/>
```

### Styling

```tsx
// Breadcrumb.tsx
<div className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-20">
  {/* Desktop */}
  <div className="hidden md:flex items-center gap-2 overflow-x-auto">
    {phases.map((phase, index) => (
      <div key={phase} className="flex items-center gap-2">
        {/* Phase */}
        <div className={`
          flex items-center gap-2 px-3 py-2 rounded-lg
          ${isCompleted ? 'bg-green-50 text-green-700' : ''}
          ${isActive ? 'bg-blue-50 text-blue-700 ring-2 ring-blue-500' : ''}
          ${isPending ? 'bg-slate-50 text-slate-400' : ''}
          ${isOverdue ? 'bg-red-50 text-red-700' : ''}
        `}>
          {/* Icon */}
          {isCompleted && <CheckIcon className="w-4 h-4" />}
          {isActive && <CircleIcon className="w-4 h-4 animate-pulse" />}
          {isPending && <CircleOutlineIcon className="w-4 h-4" />}
          {isOverdue && <AlertIcon className="w-4 h-4" />}
          
          {/* Label */}
          <span className="text-sm font-medium whitespace-nowrap">
            {phaseLabel}
          </span>
        </div>
        
        {/* Arrow */}
        {index < phases.length - 1 && (
          <ArrowRightIcon className="w-4 h-4 text-slate-300" />
        )}
      </div>
    ))}
  </div>
  
  {/* Mobile */}
  <div className="md:hidden">
    <div className="flex items-center justify-between mb-2">
      <span className="text-sm font-medium text-slate-700">
        {currentPhaseIndex + 1}/{totalPhases} {currentPhaseLabel}
      </span>
      {isOverdue && (
        <span className="text-xs text-red-600 font-medium">
          ⚠️ Temps écoulé
        </span>
      )}
    </div>
    
    {/* Progress dots */}
    <div className="flex gap-1">
      {phases.map((_, index) => (
        <div
          key={index}
          className={`
            h-2 flex-1 rounded-full
            ${index < currentPhaseIndex ? 'bg-green-500' : ''}
            ${index === currentPhaseIndex ? 'bg-blue-500' : ''}
            ${index > currentPhaseIndex ? 'bg-slate-200' : ''}
          `}
        />
      ))}
    </div>
  </div>
</div>
```

---

## ⏱️ Timer Component

### Desktop Layout

```
┌─────────────────────────────────────────┐
│ ⏱️ Prise en Charge                      │
│                                         │
│        [████████████░░░░]               │
│                                         │
│   12 min / 20 min     [60%]            │
│                                         │
│   Reste: 8 minutes                     │
└─────────────────────────────────────────┘
```

### Mobile Layout (Compact)

```
┌──────────────────────────────────┐
│ ⏱️ 12 / 20 min  [60%] ░░░░░░░░░ │
└──────────────────────────────────┘
```

### Visual States

**Couleurs selon progression**:
- **0-50%**: Vert (#10b981) - Temps suffisant
- **50-90%**: Jaune (#f59e0b) - Attention
- **90-100%**: Orange (#f97316) - Urgence
- **100%+**: Rouge (#ef4444) - Dépassement

**Animation**:
- Barre pulse légèrement quand > 90%
- Flash rouge quand atteint 100%

### Component API

```tsx
interface PhaseTimerProps {
  phaseName: string;
  startTime: Date;
  deadlineTime: Date;
  currentTime: Date;
  isOverdue?: boolean;
}

<PhaseTimer
  phaseName="Prise en charge"
  startTime={assessmentStartTime}
  deadlineTime={assessmentDeadline}
  currentTime={new Date()}
  isOverdue={false}
/>
```

### Implementation

```tsx
// PhaseTimer.tsx
export function PhaseTimer({
  phaseName,
  startTime,
  deadlineTime,
  currentTime,
  isOverdue = false,
}: PhaseTimerProps) {
  // Calculate progress
  const total = deadlineTime.getTime() - startTime.getTime();
  const elapsed = currentTime.getTime() - startTime.getTime();
  const percentage = Math.min(100, (elapsed / total) * 100);
  
  const elapsedMinutes = Math.floor(elapsed / 1000 / 60);
  const totalMinutes = Math.floor(total / 1000 / 60);
  const remainingMinutes = Math.max(0, totalMinutes - elapsedMinutes);
  
  // Color based on progress
  const getColor = () => {
    if (isOverdue || percentage >= 100) return 'red';
    if (percentage >= 90) return 'orange';
    if (percentage >= 50) return 'yellow';
    return 'green';
  };
  
  const color = getColor();
  const colorClasses = {
    green: 'bg-green-500 text-green-700',
    yellow: 'bg-yellow-500 text-yellow-700',
    orange: 'bg-orange-500 text-orange-700',
    red: 'bg-red-500 text-red-700',
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">⏱️</span>
          <span className="font-semibold text-slate-900">{phaseName}</span>
        </div>
        
        {isOverdue && (
          <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded">
            ⚠️ Dépassement
          </span>
        )}
      </div>
      
      {/* Progress Bar */}
      <div className="relative w-full h-4 bg-slate-100 rounded-full overflow-hidden mb-3">
        <div
          className={`
            h-full ${colorClasses[color]} transition-all duration-500
            ${percentage >= 90 ? 'animate-pulse' : ''}
          `}
          style={{ width: `${percentage}%` }}
        />
      </div>
      
      {/* Time Details */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <span className="text-slate-600">
            <span className="font-semibold text-slate-900">{elapsedMinutes}</span>
            {' / '}
            {totalMinutes} min
          </span>
          
          <span className={`
            font-medium
            ${color === 'red' ? 'text-red-600' : ''}
            ${color === 'orange' ? 'text-orange-600' : ''}
            ${color === 'yellow' ? 'text-yellow-600' : ''}
            ${color === 'green' ? 'text-green-600' : ''}
          `}>
            {percentage.toFixed(0)}%
          </span>
        </div>
        
        <span className="text-slate-600">
          Reste: <span className="font-semibold text-slate-900">{remainingMinutes}</span> min
        </span>
      </div>
    </div>
  );
}
```

### Mobile Compact Version

```tsx
// PhaseTimerCompact.tsx
export function PhaseTimerCompact({ ...props }: PhaseTimerProps) {
  // Same calculations...
  
  return (
    <div className="bg-white border-b border-slate-200 px-4 py-2">
      <div className="flex items-center justify-between">
        {/* Left: Icon + Time */}
        <div className="flex items-center gap-2">
          <span className="text-lg">⏱️</span>
          <span className="text-sm font-medium text-slate-900">
            {elapsedMinutes} / {totalMinutes} min
          </span>
          <span className={`
            text-xs font-semibold
            ${colorClasses[color].split(' ')[1]}
          `}>
            {percentage.toFixed(0)}%
          </span>
        </div>
        
        {/* Right: Remaining */}
        <span className="text-xs text-slate-600">
          {isOverdue ? (
            <span className="text-red-600 font-medium">⚠️ +{Math.abs(remainingMinutes)} min</span>
          ) : (
            <span>Reste {remainingMinutes} min</span>
          )}
        </span>
      </div>
      
      {/* Mini progress bar */}
      <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorClasses[color].split(' ')[0]} transition-all`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
```

---

## 📱 Layout Integration

### Desktop View

```
┌─────────────────────────────────────────────────────────────┐
│ MAD Services - Intervention #NBWT...           Jean Tremblay│
├─────────────────────────────────────────────────────────────┤
│ BREADCRUMB: [✓] Accept → [✓] Travel → [●] Assessment → ... │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ⏱️ Prise en Charge                                  │   │
│  │                                                     │   │
│  │    [████████████░░░░░░░░]  60%                     │   │
│  │                                                     │   │
│  │    12 min / 20 min      Reste: 8 minutes          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Intervention Details:                                     │
│  Client: Transport ABC Inc.                                │
│  Problème: Alternateur défectueux                          │
│                                                             │
│  [Ouvrir Modal Arrivée]                                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Mobile View

```
┌──────────────────────────────────┐
│ Intervention #NBWT...            │
├──────────────────────────────────┤
│ 3/7 Prise en charge              │
│ ●●●○○○○                          │
├──────────────────────────────────┤
│ ⏱️ 12/20 min [60%] ████░░░       │
├──────────────────────────────────┤
│                                  │
│ Client: Transport ABC Inc.       │
│ Problème: Alternateur...         │
│                                  │
│ [Ouvrir Modal]                   │
│                                  │
└──────────────────────────────────┘
```

### Sticky Positioning

```tsx
// InterventionView.tsx
<div className="min-h-screen bg-slate-50">
  {/* Header - Sticky */}
  <div className="sticky top-0 z-30 bg-white border-b">
    <InterventionHeader />
  </div>
  
  {/* Breadcrumb - Sticky below header */}
  <div className="sticky top-[64px] z-20">
    <InterventionBreadcrumb
      currentState={state}
      completedStates={completedStates}
      overduePhase={isOverdue}
    />
  </div>
  
  {/* Timer - Sticky below breadcrumb on mobile, card on desktop */}
  <div className="md:hidden sticky top-[120px] z-10">
    <PhaseTimerCompact {...timerProps} />
  </div>
  
  {/* Main Content */}
  <div className="p-4 space-y-4">
    {/* Timer card on desktop */}
    <div className="hidden md:block">
      <PhaseTimer {...timerProps} />
    </div>
    
    {/* Intervention details */}
    <IncidentDetailsCard />
    
    {/* Actions */}
    <InterventionActions />
  </div>
</div>
```

---

## 🎨 Visual Hierarchy

### Color System

**Phase States**:
```css
--color-completed: #10b981;  /* Green */
--color-active: #3b82f6;     /* Blue */
--color-pending: #94a3b8;    /* Gray */
--color-overdue: #ef4444;    /* Red */
```

**Timer Progress**:
```css
--timer-safe: #10b981;       /* 0-50% Green */
--timer-warning: #f59e0b;    /* 50-90% Yellow */
--timer-urgent: #f97316;     /* 90-100% Orange */
--timer-exceeded: #ef4444;   /* 100%+ Red */
```

### Typography

**Breadcrumb**:
- Phase labels: 14px, medium weight
- Icons: 16px

**Timer**:
- Phase name: 18px, semibold
- Time: 24px, bold (elapsed), 16px regular (total)
- Percentage: 20px, semibold
- Remaining: 14px, medium

---

## 🔄 Real-Time Updates

### Timer Hook

```tsx
// usePhaseTimer.ts
export function usePhaseTimer(
  startTime: Date | null,
  deadlineTime: Date | null
) {
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Update every second
  useEffect(() => {
    if (!startTime || !deadlineTime) return;
    
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000); // Update every second
    
    return () => clearInterval(interval);
  }, [startTime, deadlineTime]);
  
  if (!startTime || !deadlineTime) {
    return { elapsed: 0, total: 0, remaining: 0, percentage: 0, isOverdue: false };
  }
  
  const now = currentTime.getTime();
  const start = startTime.getTime();
  const deadline = deadlineTime.getTime();
  
  const elapsed = Math.max(0, now - start);
  const total = deadline - start;
  const remaining = Math.max(0, deadline - now);
  const percentage = Math.min(100, (elapsed / total) * 100);
  const isOverdue = now > deadline;
  
  return {
    elapsed: Math.floor(elapsed / 1000 / 60), // minutes
    total: Math.floor(total / 1000 / 60),
    remaining: Math.floor(remaining / 1000 / 60),
    percentage,
    isOverdue,
  };
}
```

### Usage

```tsx
// InterventionView.tsx
const {
  elapsed,
  total,
  remaining,
  percentage,
  isOverdue,
} = usePhaseTimer(context?.assessmentStartTime, context?.assessmentDeadline);

return (
  <>
    <InterventionBreadcrumb
      currentState={state}
      completedStates={getCompletedStates(state)}
      overduePhase={isOverdue}
    />
    
    <PhaseTimer
      phaseName={getPhaseLabel(state)}
      startTime={context?.assessmentStartTime}
      deadlineTime={context?.assessmentDeadline}
      currentTime={new Date()}
      isOverdue={isOverdue}
    />
  </>
);
```

---

## 🎯 User Experience

### First Impression (Tech opens intervention)

```
1. Sees breadcrumb: "Oh, I'm at step 3 of 7"
2. Sees timer: "I have 8 minutes left for this phase"
3. Sees color: Green = "I'm good", Yellow = "Need to hurry"
4. Feels urgency: Timer counting down creates Hot Potato effect
```

### During Work

```
Timer ticking down:
  20 min → 15 min (Green, calm)
  15 min → 10 min (Yellow, attention)
  10 min → 5 min (Orange, urgency)
  5 min → 0 min (Red, critical)
  
Breadcrumb shows progress:
  [✓] [✓] [●] [ ] [ ] [ ] [ ]
  "2 phases done, 4 to go"
```

### Completion

```
Phase completes:
  1. Breadcrumb updates: [✓] checkmark appears
  2. Timer disappears for brief moment
  3. Next phase timer appears
  4. Smooth transition keeps momentum
```

---

## 📊 Analytics Opportunities

### Trackable Metrics

**Per Phase**:
- Average time vs allocated time
- Percentage of phases completed on time
- Most common overdue phases

**Per Tech**:
- Average phase completion time
- On-time delivery rate
- Phases where tech excels/struggles

**Dashboard Ideas**:
```
Tech Performance:
  On-time rate: 85%
  Average Assessment: 12 min (vs 15 allocated)
  Average Diagnostic: 35 min (vs 30 allocated) ⚠️
  Average Repair: 42 min (vs 45 allocated)
```

---

## 🛠️ Implementation Checklist

### Phase 1 - Components
- [ ] Create `InterventionBreadcrumb.tsx`
- [ ] Create `PhaseTimer.tsx`
- [ ] Create `PhaseTimerCompact.tsx` (mobile)
- [ ] Create `usePhaseTimer.ts` hook

### Phase 2 - State Machine Integration
- [ ] Add phase labels helper
- [ ] Add completed states calculator
- [ ] Wire timer to context (startTime, deadline)
- [ ] Handle timer updates on transitions

### Phase 3 - Styling
- [ ] Desktop responsive layout
- [ ] Mobile compact layout
- [ ] Color system implementation
- [ ] Animations (pulse, transitions)

### Phase 4 - Testing
- [ ] Test timer accuracy (1 second updates)
- [ ] Test color transitions at thresholds
- [ ] Test breadcrumb state updates
- [ ] Test mobile vs desktop layouts

---

## ✅ Benefits

### For Tech
- ✅ Always knows where he is (breadcrumb)
- ✅ Always knows time remaining (timer)
- ✅ Visual urgency cues (colors)
- ✅ Sense of progress (checkmarks)

### For Dispatcher
- ✅ Can see which phase tech is in (real-time)
- ✅ Can anticipate delays (timer visible)
- ✅ Can intervene proactively

### For MAD Services
- ✅ Reinforces Hot Potato principle
- ✅ Reduces wasted time between phases
- ✅ Creates accountability
- ✅ Improves time estimates with data

---

## 🎨 Visual Examples

### Timer Color States

**0-50% (Green) - Calm**:
```
⏱️ Prise en Charge
[████████████░░░░░░░░] 40%
8 min / 20 min    Reste: 12 minutes
```

**50-90% (Yellow) - Attention**:
```
⏱️ Prise en Charge
[████████████████░░░░] 75%
15 min / 20 min    Reste: 5 minutes
```

**90-100% (Orange) - Urgence**:
```
⏱️ Prise en Charge
[██████████████████░░] 95% (pulsing)
19 min / 20 min    Reste: 1 minute
```

**100%+ (Red) - Dépassement**:
```
⏱️ Prise en Charge ⚠️ Dépassement
[████████████████████] 110%
22 min / 20 min    Dépassé: +2 min
```

---

## 📱 Mobile Considerations

### Touch Targets
- Breadcrumb phases: Not tappable (informational only)
- Timer: Not tappable (informational only)
- Keep UI simple and readable

### Performance
- Update timer every 1 second (acceptable CPU)
- Use CSS transforms for animations (GPU accelerated)
- Debounce state updates

### Battery
- Timer updates only when app active
- Pause updates when app backgrounded
- Resume on app foregrounded

---

## ✅ Status: Specification Complete

Timer + Breadcrumb fully specified with:
- ✅ Desktop & mobile layouts
- ✅ Color system based on urgency
- ✅ Real-time updates (1 second)
- ✅ Sticky positioning
- ✅ Component APIs
- ✅ Integration examples
- ✅ Analytics opportunities

**Ready for implementation!** 🚀
