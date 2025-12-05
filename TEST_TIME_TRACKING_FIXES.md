# Test Plan: Time Tracking Display Fixes

**Date**: 2025-11-22  
**Status**: ✅ Ready for Testing  
**Duration**: 5 minutes

---

## 🎯 What Was Fixed

### Before
```
Display: 400 / 20 min | 100% | Dépassé: +0
```

### After
```
Display: 400 / 20 min | 2000% | Dépassé: +380 min
```

---

## ✅ Quick Test Checklist

### Test 1: Verify Fix in Browser (2 min)

1. **Open the tech dashboard**:
   ```
   http://localhost:3000/tech
   ```

2. **Navigate to any intervention that's in progress or overdue**

3. **Look for the PhaseTimer component** (shows current phase progress)

4. **Verify the display**:
   - [ ] Elapsed minutes shows actual value
   - [ ] Total minutes shows allocated time
   - [ ] Percentage shows true value (not capped at 100%)
   - [ ] If overdue: "Dépassé: +X min" shows correct overrun

### Test 2: Check Different Scenarios (3 min)

#### Scenario A: Normal Progress (<100%)
- [ ] Percentage increases normally (e.g., 45%, 67%, 89%)
- [ ] "Reste: X min" counts down
- [ ] Color transitions green → yellow → orange

#### Scenario B: At Deadline (100%)
- [ ] Shows exactly 100%
- [ ] "Reste: 0 min"
- [ ] Color is orange/red

#### Scenario C: Overdue (>100%)
- [ ] Percentage exceeds 100% (e.g., 105%, 150%, 2000%)
- [ ] Shows "Dépassé: +X min" with correct overrun
- [ ] Color is red
- [ ] "⚠️ Dépassement" badge visible

---

## 🧪 Detailed Test Scenarios

### Scenario 1: Create New Intervention (Watch Timer)

1. **Create test intervention**:
   - Use "Nouvelle Vue" button or debug buttons
   - Assign to yourself as tech
   - Accept and start phases

2. **Observe timer behavior**:
   - Should start at 0%
   - Should increase smoothly every second
   - Should show accurate "Reste: X min"

3. **Expected display** (example at 5 min into 20 min phase):
   ```
   5 / 20 min | 25% | Reste: 15 min
   ```

### Scenario 2: Check Overdue Intervention

1. **Find intervention with severe overrun** (like screenshot):
   - Look for interventions that have been open for hours
   - Or use database to manually set old timestamps

2. **Expected display** (if 400 min elapsed on 20 min phase):
   ```
   400 / 20 min | 2000% | Dépassé: +380 min
   ```

3. **Verify**:
   - [ ] Percentage shows 2000% (not 100%)
   - [ ] Dépassé shows +380 min (not +0)
   - [ ] Progress bar is red and full
   - [ ] "⚠️ Dépassement" badge visible

### Scenario 3: Test Mobile View (If Applicable)

1. **Open DevTools** → Toggle device toolbar (Ctrl+Shift+M)

2. **Navigate to intervention page**

3. **Verify PhaseTimerCompact** (mobile version):
   - [ ] Shows same values as desktop
   - [ ] Compact layout works
   - [ ] Colors correct

---

## 🔍 Visual Indicators to Check

### Progress Bar Colors
- **0-50%**: Green `bg-green-500`
- **50-90%**: Yellow `bg-yellow-500`
- **90-100%**: Orange `bg-orange-500`
- **100%+**: Red `bg-red-500`

### Text Colors
- **Normal progress**: Gray text `text-slate-600`
- **Near deadline (>90%)**: Orange text `text-orange-700`
- **Overdue**: Red text `text-red-600`

### Warning Badges
- **Overdue**: Red badge with "⚠️ Dépassement"
- **Near deadline**: Orange badge (optional)

---

## 📊 Data Validation

### Math Check
If you see: `400 / 20 min | 2000% | Dépassé: +380 min`

**Verify calculations**:
- Percentage: `400 / 20 × 100 = 2000%` ✅
- Overrun: `400 - 20 = 380 min` ✅
- Display: `+380 min` ✅

### Edge Cases to Test
1. **Exactly at deadline**: Should show `100%` and `Reste: 0 min`
2. **1 minute over**: Should show `~105%` and `Dépassé: +1 min`
3. **Severe overrun**: Should show actual percentage (e.g., 2000%)

---

## 🐛 What to Watch For

### Potential Issues
- [ ] Progress bar extends beyond container (should stay at 100% width)
- [ ] Percentage still capped at 100% (means fix didn't apply)
- [ ] "Dépassé: +0" still shows (means fix didn't apply)
- [ ] Console errors about timer
- [ ] Timer not updating every second

### If Problems Found
1. **Hard refresh browser**: Ctrl+Shift+R
2. **Clear cache**: DevTools → Network → Disable cache
3. **Check console**: F12 → Console tab for errors
4. **Verify server restarted**: Should pick up new code

---

## 📝 Test Results Template

```
## Test Results - [Your Name] - [Date/Time]

### Environment
- Browser: [Chrome/Firefox/Edge]
- URL: http://localhost:3000/tech
- Incident ID: [ID tested]

### Test 1: Normal Progress
- Status: [PASS/FAIL]
- Notes: [Any observations]

### Test 2: At Deadline (100%)
- Status: [PASS/FAIL]
- Notes: [Any observations]

### Test 3: Overdue (>100%)
- Status: [PASS/FAIL]
- Percentage shown: [e.g., 2000%]
- Dépassé shown: [e.g., +380 min]
- Notes: [Any observations]

### Issues Found
- [List any bugs or unexpected behavior]

### Screenshots
- [Attach if possible]
```

---

## 🚀 Quick Automated Test

Run the automated test suite:

```powershell
npm exec tsx scripts/test-phase-timer-calculations.ts
```

**Expected output**:
```
✅ Test Case 1: On-Time Phase (50%) - PASSED
✅ Test Case 2: At Deadline (100%) - PASSED
✅ Test Case 3: Overdue by 10 Minutes (108%) - PASSED
✅ Test Case 4: Severely Overdue (2000%) - PASSED

🎉 ALL TESTS PASSED!
```

---

## 🎓 Understanding the Fix

### What Changed
1. **Removed `Math.min(100, percentage)`** → Allows > 100%
2. **Removed `Math.max(0, remaining)`** → Allows negative time

### What Stayed the Same
- ✅ Progress bar visual width still caps at 100%
- ✅ Color coding still works
- ✅ Timer updates every second
- ✅ All other logic unchanged

### Why It Matters
- **Before**: Couldn't tell if intervention was 105% or 2000% over
- **After**: Clear visibility of time overrun severity
- **Impact**: Better resource allocation, billing, management

---

## 📞 Support

### If Tests Pass
✅ Mark as verified and notify team

### If Tests Fail
1. Document exact issue
2. Take screenshot
3. Check console errors
4. Provide incident ID that shows issue

---

**Test Status**: ⏳ Awaiting Manual Verification  
**Next Step**: Test in browser with real/test incidents
