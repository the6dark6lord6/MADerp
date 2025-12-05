# Debug Skip Buttons - Complete Implementation

**Date**: 2025-11-12
**Feature**: Boutons "Skip" pour tester flow rapidement sans photos/vidéos
**Status**: ✅ Complete

---

## 🧪 Boutons Debug Ajoutés

### 1. ArrivalModal - Skip Photos ✅

**Button**: `🧪 Debug: Skip Photos`

**Action**: 
- Soumet 4 photos debug (fake URLs)
- Transition COMPLETE_ASSESSMENT
- État: ASSESSING → DIAGNOSING

**Code**:
```tsx
onClick={() => handleSubmit([
  'debug-photo-1.jpg',
  'debug-photo-2.jpg', 
  'debug-photo-3.jpg',
  'debug-photo-4.jpg'
])}
```

### 2. DiagnosticModal - Skip Vidéo ✅

**Button**: `🧪 Debug: Skip Vidéo Diagnostic`

**Action**:
- Soumet vidéo debug (fake URL)
- Transition COMPLETE_DIAGNOSTIC
- État: DIAGNOSING → REPAIRING

**Code**:
```tsx
onClick={async () => {
  const debugUrl = 'debug-diagnostic-video.mp4';
  setVideoUrl(debugUrl);
  await onVideoSubmit(debugUrl);
}}
```

### 3. RepairModal - Skip Vidéo ✅

**Button**: `🧪 Debug: Skip Vidéo Réparation`

**Action**:
- Soumet vidéo debug (fake URL)
- Passe à step 'resolution' (question "Réglé?")

**Code**:
```tsx
onClick={async () => {
  const debugUrl = 'debug-repair-video.mp4';
  setVideoUrl(debugUrl);
  await onVideoSubmit(debugUrl);
  setStep('resolution');
}}
```

### 4. RepairModal - Skip Photos (OUI) ✅

**Button**: `🧪 Debug: OUI (Skip Photos)`

**Action**:
- Répond "OUI" avec photos debug
- Transition COMPLETE_REPAIR (resolved: true)
- État: REPAIRING → FINALIZING

**Code**:
```tsx
onClick={() => handleResolved(true, [
  'debug-photo-1.jpg',
  'debug-photo-2.jpg',
  'debug-photo-3.jpg'
])}
```

### 5. FinalizationModal - Skip Photos + Rapport ✅

**Button**: `🧪 Debug: Skip Photos + Rapport`

**Action**:
- Soumet photos + rapport debug
- Transition COMPLETE_FINALIZATION
- État: FINALIZING → TRAVELING_TO_BASE

**Code**:
```tsx
onClick={async () => {
  await onSubmit({
    finalPhotos: ['debug-final-1.jpg', 'debug-final-2.jpg', 'debug-final-3.jpg'],
    finalReport: 'Intervention complétée avec succès (debug mode)',
  });
}}
```

---

## 🚀 Test Flow Rapide

### Complete Flow en 1 Minute

**Start**: http://localhost:3000/tech → Bouton + bleu

```
1. PENDING_ACCEPTANCE
   → AcceptanceModal s'ouvre
   → Clic "Accepter"
   → État: PREPARATION (2 secondes)
   
2. PREPARATION
   → ReadinessModal s'ouvre
   → Clic X pour fermer
   → Clic "Debug: Quitter Geofence"
   → État: TRAVELING_TO_SITE (2 secondes)
   
3. TRAVELING_TO_SITE
   → Clic "Debug: Arrival"
   → ArrivalModal s'ouvre
   → Clic "🧪 Debug: Skip Photos"
   → État: DIAGNOSING (2 secondes)
   
4. DIAGNOSING
   → DiagnosticModal s'ouvre auto
   → Clic "🧪 Debug: Skip Vidéo Diagnostic"
   → État: REPAIRING (2 secondes)
   
5. REPAIRING
   → RepairModal s'ouvre auto
   → Clic "🧪 Debug: Skip Vidéo Réparation"
   → Question "Réglé?" apparaît
   → Clic "🧪 Debug: OUI (Skip Photos)"
   → État: FINALIZING (2 secondes)
   
6. FINALIZING
   → FinalizationModal s'ouvre auto
   → Clic "🧪 Debug: Skip Photos + Rapport"
   → État: TRAVELING_TO_BASE (2 secondes)
   
7. TRAVELING_TO_BASE
   → Intervention presque terminée!
```

**Total time**: ~1 minute pour tout le flow! ⚡

---

## 🎨 Visual Debug Buttons

### Appearance

**Color**: Purple (`bg-purple-600`)
- Différent des boutons normaux (bleu, vert)
- Facilement identifiable comme debug

**Icon**: 🧪 Test tube

**Size**: Petit (`text-sm`, padding réduit)

**Position**: Au-dessus des boutons normaux

**Only in dev**: `process.env.NODE_ENV === 'development'`

### Example Layout

```
┌─────────────────────────────────────┐
│ 🔍 Diagnostic - Problème #1         │
├─────────────────────────────────────┤
│                                     │
│ Enregistre ta vidéo hypothèse...    │
│                                     │
│ [🧪 Debug: Skip Vidéo Diagnostic]  │ ← Purple
│                                     │
│ [📹 Enregistrer Hypothèse]          │ ← Blue
│                                     │
└─────────────────────────────────────┘
```

---

## 🧪 Debug Button Summary

| Modal | Button | Action |
|-------|--------|--------|
| **ArrivalModal** | Skip Photos | Submit 4 fake photos → DIAGNOSING |
| **DiagnosticModal** | Skip Vidéo | Submit fake video → REPAIRING |
| **RepairModal** | Skip Vidéo | Submit fake video → Resolution question |
| **RepairModal** | OUI (Skip Photos) | Answer YES with fake photos → FINALIZING |
| **FinalizationModal** | Skip Photos + Rapport | Submit fake photos + report → TRAVELING_TO_BASE |

Plus boutons debug existants:
| Location | Button | Action |
|----------|--------|--------|
| **InterventionView** | Quitter Geofence | PREPARATION → TRAVELING_TO_SITE |
| **InterventionView** | Logbook | (future) |
| **InterventionView** | Acceptance, Readiness, etc. | Open modals manually |

---

## Production Safety

### Buttons Hidden in Production

**Check**:
```tsx
{process.env.NODE_ENV === 'development' && (
  <button>🧪 Debug: Skip...</button>
)}
```

**Result**:
- ✅ Visible in dev (`npm run dev`)
- ❌ Hidden in production (`npm run build` + `npm start`)

### No Security Risk

- Buttons only in UI layer
- No API bypass
- Transitions still validated
- Just saves time clicking through

---

## Testing

### Test Each Skip Button

**ArrivalModal**:
```
1. Open intervention in ASSESSING state
2. ArrivalModal should open
3. See purple "Skip Photos" button
4. Click it
5. Verify: State → DIAGNOSING
6. Verify: DiagnosticModal opens auto
```

**DiagnosticModal**:
```
1. State: DIAGNOSING
2. DiagnosticModal open
3. See purple "Skip Vidéo" button
4. Click it
5. Verify: State → REPAIRING
6. Verify: RepairModal opens auto
```

**RepairModal Step 1**:
```
1. State: REPAIRING
2. RepairModal open (step video)
3. See purple "Skip Vidéo" button
4. Click it
5. Verify: Step → resolution
6. See "Réglé?" question
```

**RepairModal Step 2**:
```
1. RepairModal (step resolution)
2. See purple "OUI (Skip Photos)" button
3. Click it
4. Verify: State → FINALIZING
5. Verify: FinalizationModal opens auto
```

**FinalizationModal**:
```
1. State: FINALIZING
2. FinalizationModal open
3. See purple "Skip Photos + Rapport" button
4. Click it
5. Verify: State → TRAVELING_TO_BASE
6. Intervention presque terminée!
```

---

## ✅ Status: All Skip Buttons Implemented

Boutons debug ajoutés dans:
- ✅ ArrivalModal (skip 4 photos)
- ✅ DiagnosticModal (skip vidéo)
- ✅ RepairModal (skip vidéo + skip photos)
- ✅ FinalizationModal (skip photos + rapport)

**Benefit**: Test complet flow en ~1 minute au lieu de ~15 minutes! ⚡

**Test it**: Create new incident → Click all purple debug buttons → Complete flow! 🚀
