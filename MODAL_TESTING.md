# Modal System - Testing Guide

## 🚀 Quick Start

### 1. Server Running
```bash
npm run dev
# Currently on: http://localhost:3003
```

### 2. Test Incident Created
```
ID: c2NI2AVhA_HgpxSiOaZtG
URL: http://localhost:3003/intervention/c2NI2AVhA_HgpxSiOaZtG
```

### 3. Test the Modals

Navigate to the intervention page and click the debug buttons at the top:

**Debug Panel (Purple Box):**
- 📍 **Arrival** - Test arrival modal (Phase 1 doc)
- 🔄 **Pool 50%** - Test mid-progress check
- ⏰ **Pool 90%** - Test time warning
- 🚨 **Pool 100%** - Test time exceeded (non-closable)
- ⚠️ **Exit Warning** - Test geofence exit warning

---

## 🧪 Test Scenarios

### Scenario 1: Arrival Flow

1. Click "📍 Arrival" button
2. Modal opens showing:
   - Phase 1 info (15min alloués)
   - Required documentation list
   - Problem description textarea
   - "Plus tard" / "Commencer" buttons
3. Enter problem description: "Test - Alternateur défectueux"
4. Click "✅ Commencer"
5. **Expected**: Modal closes, console logs submission

**Verification**:
- ✅ Modal opens with correct content
- ✅ Can close with "⏰ Plus tard"
- ✅ Can submit with description
- ✅ Console shows: "Arrival data submitted"

---

### Scenario 2: Pool Progress - 50%

1. Click "🔄 Pool 50%" button
2. Modal opens showing:
   - "Mi-parcours" title
   - Time elapsed/remaining
   - Iteration count
   - 4 mood options (😊 😐 😟 🆘)
3. Click any option
4. **Expected**: Modal closes, console logs response

**Verification**:
- ✅ Non-intrusive tone
- ✅ Progress bar shows ~50%
- ✅ All 4 options clickable
- ✅ Console shows: "Pool progress response: {status: ...}"

---

### Scenario 3: Pool Progress - 90%

1. Click "⏰ Pool 90%" button
2. Modal opens showing:
   - "Attention - Temps presque écoulé"
   - Orange theme
   - 3 options (✅ Oui / ⏱️ Prolongation / ☎️ Répartiteur)
   - Notes textarea
3. Add notes: "Problème complexe"
4. Click "⏱️ Besoin prolongation"
5. **Expected**: Modal closes, logs response with notes

**Verification**:
- ✅ Warning tone but not panic
- ✅ Progress bar orange ~90%
- ✅ Notes optional
- ✅ Console shows notes included

---

### Scenario 4: Pool Progress - 100% (CRITICAL)

1. Click "🚨 Pool 100%" button
2. Modal opens showing:
   - "Temps pool écoulé!" title
   - Red theme
   - "Horloge suspendue" warning
   - Red banner: "Pool dépassé - Action requise"
   - 3 escalation options only
3. Try pressing ESC
4. **Expected**: Modal DOES NOT close (non-closable)
5. Try clicking overlay
6. **Expected**: Modal DOES NOT close
7. Click "☎️ Appeler aviseur"
8. **Expected**: Modal closes, logs call advisor

**Verification**:
- ✅ Cannot close by ESC or overlay click
- ✅ No X button in header
- ✅ Critical red theme
- ✅ Only escalation options available
- ✅ Console shows: "Pool progress response: {status: 'call-advisor'}"

---

### Scenario 5: Exit Warning

1. Click "⚠️ Exit Warning" button
2. Modal opens showing:
   - "Attention!" title
   - List of missing deliverables (red X)
   - Geographic warning: "500km plus loin"
   - Consequences list
   - "Retourner soumettre" / "Quitter quand même" buttons
3. Click "↩️ Retourner soumettre"
4. **Expected**: Modal closes, console logs return
5. Click button again
6. Click "🚪 Quitter quand même"
7. **Expected**: Confirmation dialog appears
8. Confirm
9. **Expected**: Modal closes, console logs force exit

**Verification**:
- ✅ Geographic context clear
- ✅ Consequences explained
- ✅ Return option emphasized (green)
- ✅ Force exit requires confirmation
- ✅ Console shows appropriate action

---

## 📊 Checklist - All Modals

### Visual Quality
- [ ] Animations smooth (fade + zoom)
- [ ] Overlay blur effect works
- [ ] Modal centered on all screen sizes
- [ ] Typography hierarchy clear
- [ ] Colors match design system
- [ ] Emojis render correctly
- [ ] Spacing generous, not cramped

### Interaction
- [ ] Click overlay closes (except 100%)
- [ ] ESC key closes (except 100%)
- [ ] Buttons have hover states
- [ ] Textareas have focus ring
- [ ] All buttons functional
- [ ] No console errors

### Content
- [ ] Text in French
- [ ] Professional tone
- [ ] Context always explained
- [ ] Actions clear
- [ ] Consequences stated
- [ ] Timing info visible

### Integration
- [ ] Debug buttons work
- [ ] Console logs correct data
- [ ] Modal state managed globally
- [ ] No duplicate modals
- [ ] Proper cleanup on close

---

## 🐛 Known Issues

1. **Port Mismatch**: Server on 3003 but configs say 3002
   - Not a blocker, just update .env.local if needed

2. **Automatic Triggers Not Active**: 
   - Geofence detection not yet connected
   - Pool timer triggers not yet wired
   - Use debug buttons for now

3. **Photo Capture Not Implemented**:
   - Modals reference photos but no upload yet
   - Next iteration will add camera component

4. **Deliverables Tracking Stubbed**:
   - `hasRequiredDeliverables` always true
   - `missingDeliverables` empty array
   - Will be calculated dynamically next

---

## ✅ Success Criteria

**Phase 3.1 (Modals) is complete when:**

1. ✅ All 5 modal types render correctly
2. ✅ Debug buttons trigger all modals
3. ✅ 100% modal is non-closable
4. ✅ All other modals are closable
5. ✅ Callbacks log to console
6. ✅ Animations work smoothly
7. ✅ No TypeScript errors
8. ✅ No runtime errors
9. ✅ Mobile-responsive layout
10. ✅ Professional B2B aesthetic

**Status**: ✅ READY FOR TESTING

---

## 🎯 Next Steps After Testing

### Phase 3.2: Photo/Video Capture
- Camera access component
- Photo compression + watermark
- Video recording (30-90s limit)
- Upload to storage

### Phase 3.3: Iteration Modal
- Form hypothesis + mode toggle
- Video + photos capture
- Test outcome selection
- Submit to API

### Phase 3.4: Finalization Modal
- Photos after repair
- Photos replaced parts
- Free-form report textarea
- Submit to complete intervention

### Phase 3.5: Real Integration
- Wire geofencing to arrival/exit
- Wire pool timer to progress modals
- Calculate deliverables dynamically
- Remove debug buttons (or hide in dev mode)

---

## 📝 Testing Notes

**Date**: 2025-11-10  
**Tester**: _____  
**Browser**: _____  
**Device**: _____  

**Results**:
- [ ] All modals tested
- [ ] Visual quality approved
- [ ] Interactions smooth
- [ ] Content clear and professional
- [ ] No blockers found

**Issues Found**:
1. 
2. 
3. 

**Approved for merge**: [ ] Yes [ ] No

---

**Happy Testing! 🎉**
