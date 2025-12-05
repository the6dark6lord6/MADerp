# 🧪 Test Timer + Breadcrumb - NOW!

**Date**: 2025-11-12
**Status**: ✅ Ready to Test

---

## 🚀 Setup Complete

**Serveurs**:
- ✅ Dev server running on port 3000
- ✅ ngrok tunnel: https://coral-unluckiest-september.ngrok-free.dev
- ✅ Incident reset to PENDING_ACCEPTANCE state

**Components créés**:
- ✅ InterventionBreadcrumb (desktop + mobile)
- ✅ PhaseTimer (desktop)
- ✅ PhaseTimerCompact (mobile)
- ✅ usePhaseTimer hook
- ✅ Phase helpers

**Integration**:
- ✅ Breadcrumb intégré dans InterventionView
- ✅ Timer intégré (desktop + mobile)
- ✅ Real-time updates (1 seconde)

---

## 📱 Test sur Mobile (Recommandé)

### URL
https://coral-unluckiest-september.ngrok-free.dev

### Credentials
- Email: `jean.tremblay@madservices.pro`
- Password: `password123`

### Steps

**1. Login**
```
1. Open ngrok URL on mobile
2. Click "Visit Site" (ngrok warning)
3. Enter credentials
4. Click "Se connecter"
```

**2. Navigate to Intervention**
```
1. Dashboard s'affiche
2. Click "Interventions Actives"
3. Click on intervention (NBWT-Kyl...)
```

**3. Vérifier Breadcrumb**
```
✅ Should see:
   1/8 Acceptation
   ●○○○○○○○

✅ First dot should be blue (active)
✅ Other dots should be gray (pending)
```

**4. Vérifier Timer**
```
✅ Should see sticky header:
   ⏱️ 0/10 min [0%] ░░░░░░░░

✅ Timer should update every second:
   0 → 1 → 2 → 3...

✅ Progress bar should fill:
   ░░░░░░░░ → █░░░░░░░ → ██░░░░░░ ...

✅ Color should be green (0-50%)
```

**5. Test Timer Colors** (wait or manipulate deadline)
```
0-50%: Green ████████░░░░░░░░
50-90%: Yellow ████████████░░░░
90-100%: Orange + Pulse ████████████████░░
100%+: Red + Pulse ████████████████████
```

**6. Test AcceptanceModal**
```
✅ Modal should open automatically (PENDING_ACCEPTANCE)
✅ Breadcrumb visible behind modal
✅ Timer continues in background
✅ Can close modal with X
✅ Timer still updates
```

---

## 💻 Test sur Desktop

### URL
http://localhost:3000

### Steps (Same as mobile)

**Additional checks for desktop**:
```
✅ Breadcrumb horizontal layout:
   [✓] Accept → [✓] Travel → [●] Assessment → [ ] Diagnostic → ...

✅ Timer full card:
   ┌────────────────────────────┐
   │ ⏱️ Acceptation             │
   │ [████░░░░]  40%           │
   │ 4 / 10 min  Reste: 6 min  │
   └────────────────────────────┘

✅ Arrows between phases
✅ Icons: ✓ (completed), ● (active), ○ (pending)
```

---

## 🧪 Test Checklist

### Breadcrumb Mobile
- [ ] Shows "1/8 Acceptation"
- [ ] Progress dots visible (●○○○○○○○)
- [ ] First dot blue (active)
- [ ] Other dots gray (pending)
- [ ] Sticky positioning works
- [ ] No layout shift

### Breadcrumb Desktop
- [ ] Horizontal flow with arrows
- [ ] All 8 phases visible
- [ ] Active phase highlighted (blue)
- [ ] Pending phases grayed out
- [ ] Icons visible (●, ○)
- [ ] Responsive (scrollable if narrow)

### Timer Mobile
- [ ] Sticky below breadcrumb
- [ ] Shows "⏱️ 0/10 min [0%]"
- [ ] Mini progress bar visible
- [ ] Updates every 1 second
- [ ] Percentage increases
- [ ] Color changes at thresholds
- [ ] Doesn't block content

### Timer Desktop
- [ ] Large card in main content
- [ ] Progress bar visible
- [ ] Elapsed / Total / Remaining
- [ ] Percentage display
- [ ] Updates every 1 second
- [ ] Color transitions smooth
- [ ] Pulse animation at >90%

### Real-Time Updates
- [ ] Timer increments every second
- [ ] Progress bar fills smoothly
- [ ] Percentage updates
- [ ] Remaining time decreases
- [ ] No lag or stutter
- [ ] No memory leaks (check DevTools)

### Overdue State
- [ ] When timer reaches 100%
- [ ] Color turns red
- [ ] "Dépassement" badge shows
- [ ] Shows "+X min" overdue
- [ ] Pulse animation active

---

## 🐛 Debug Tools

### Browser Console

Open DevTools (F12):
```javascript
// Check current state
// Should see logs from components

// Check context
// Look for state machine context

// Check timer updates
// Should see updates every second
```

### React DevTools

Look for components:
```
InterventionViewContent
  ├─ InterventionBreadcrumb
  │    ├─ currentState: "PENDING_ACCEPTANCE"
  │    └─ completedStates: []
  ├─ PhaseTimerCompact (mobile)
  │    └─ percentage: X%
  └─ PhaseTimer (desktop)
       └─ percentage: X%
```

### Network Tab

Check API calls:
```
GET /api/intervention/[id]/state → Should return context
GET /api/incident/[id] → Should return incident data
POST /api/gps/track → GPS tracking
```

---

## 📸 Screenshots to Verify

### Mobile View

**Top of page should look like**:
```
┌────────────────────────────────┐
│ Intervention #NBWT...          │
├────────────────────────────────┤
│ 📋 1/8 Acceptation             │
│ ●○○○○○○○                       │
├────────────────────────────────┤
│ ⏱️ 0/10 min [2%] █░░░░░░      │
├────────────────────────────────┤
│                                │
│ Client: Transport ABC Inc.     │
│ ...                            │
```

### Desktop View

**Should see**:
```
┌──────────────────────────────────────────────┐
│ [●] Acceptation → [ ] Déplacement → [ ]...  │
├──────────────────────────────────────────────┤
│                                              │
│ ┌──────────────────────────────────────┐   │
│ │ ⏱️ Acceptation                       │   │
│ │ [████░░░░░░░░]  30%                 │   │
│ │ 3 / 10 min      Reste: 7 minutes    │   │
│ └──────────────────────────────────────┘   │
│                                              │
│ Client: Transport ABC Inc.                   │
│ ...                                          │
```

---

## ⚠️ Expected Issues & Solutions

### Issue 1: Timer Not Updating

**If timer shows 0/10 and doesn't update**:
- Check browser console for errors
- Verify startTime and deadlineTime exist in context
- Check hook is running (useEffect dependencies)

**Solution**: 
```
Context should have:
{
  state: "PENDING_ACCEPTANCE",
  acceptanceStartTime: Date,
  acceptanceDeadline: Date
}
```

### Issue 2: Breadcrumb Shows Wrong Phase

**If breadcrumb shows old state (TRAVELING)**:
- Context not updated to new format
- Need to reset incident

**Solution**:
```bash
npx tsx scripts/reset-incident-new-state.ts
# Then refresh page
```

### Issue 3: Components Not Visible

**If breadcrumb/timer missing**:
- Check compilation errors in terminal
- Check browser console
- Verify imports

**Solution**: Look for TypeScript errors in dev server terminal

### Issue 4: Styling Issues

**If layout broken**:
- Check Tailwind classes compiled
- Check sticky positioning
- Check z-index layering

**Solution**: Rebuild Tailwind or restart dev server

---

## ✅ Success Criteria

### Minimum (Must Have)
- ✅ Breadcrumb visible (mobile or desktop)
- ✅ Shows correct phase (PENDING_ACCEPTANCE)
- ✅ Timer visible
- ✅ Timer updates (at least once)
- ✅ No console errors

### Good (Should Have)
- ✅ Timer updates every second
- ✅ Progress bar fills
- ✅ Percentage increases
- ✅ Color is green
- ✅ Sticky positioning works

### Excellent (Nice to Have)
- ✅ Smooth animations
- ✅ Responsive layouts perfect
- ✅ Color transitions smooth
- ✅ Pulse animation at >90%
- ✅ Overdue state works

---

## 🎯 Test Now!

**URL Mobile**: https://coral-unluckiest-september.ngrok-free.dev

**URL Desktop**: http://localhost:3000

**Path**: `/intervention/NBWT-KylfjowDgwjuz8mA`

**Login**: jean.tremblay@madservices.pro / password123

**Expected**: 
- Breadcrumb: "1/8 Acceptation"
- Timer: "0/10 min [X%]" (ticking)
- Modal: AcceptanceModal opens

**Go test it!** 🚀

**Report back**: 
- ✅ Ce qui fonctionne
- ❌ Ce qui ne fonctionne pas
- 📸 Screenshots if possible
