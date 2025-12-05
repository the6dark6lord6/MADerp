# 🔧 Fix: RepairModal State Reset Bug

**Date**: 2025-11-22  
**Bug**: Flash/crash lors de l'ouverture PhotoCapture après "OUI"  
**Cause**: State reset pendant transitions  
**Status**: ✅ FIX APPLIQUÉ

---

## 🐛 Symptôme Original

```
User clique "✅ OUI"
  ↓
Flash rapide (PhotoCapture essaie de s'ouvrir)
  ↓
Crash / Retour à la question
  ↓
Debug Panel montre:
  resolutionPhase: question  ← Devrait être 'photos'!
  showPhotoCapture: false
```

---

## 🔍 Diagnostic

### Debug Panel Révélait

```
step: resolution               ✅ OK
resolutionPhase: question      ❌ DEVRAIT être 'photos'
showVideoRecorder: false       ✅ OK
showPhotoCapture: false        ❌ DEVRAIT être 'true'
videos.length: 1               ✅ OK
repairPhotos.length: 0         ✅ OK
```

**Conclusion**: Les états `resolutionPhase` et `showPhotoCapture` se réinitialisent immédiatement après `setState`.

---

## 🎯 Cause Racine

### Problem: Pas de useEffect pour gérer lifecycle

Le modal **n'avait AUCUN useEffect** pour gérer:
- Quand le modal s'ouvre (`isOpen` true → false)
- Quand le modal se ferme
- Reset des états

**Résultat**: États pouvaient se réinitialiser n'importe quand pendant les transitions

---

## ✅ Solution Appliquée

### 1. Ajout useEffect State Logging

**But**: Voir TOUS les changements d'états en temps réel

```typescript
// Debug: Log state changes
useEffect(() => {
  console.log('🔄 RepairModal state changed:', {
    step,
    resolutionPhase,
    showPhotoCapture,
    isOpen,
  });
}, [step, resolutionPhase, showPhotoCapture, isOpen]);
```

**Output Console**:
```
🔄 RepairModal state changed: { step: 'resolution', resolutionPhase: 'question', ... }
🔄 RepairModal state changed: { step: 'resolution', resolutionPhase: 'photos', ... }
```

---

### 2. Ajout useEffect Lifecycle Management

**But**: Reset états SEULEMENT quand modal se ferme, PAS pendant transitions

```typescript
// Reset state only when modal opens/closes
useEffect(() => {
  if (isOpen) {
    console.log('📖 RepairModal opened - initializing state');
    // Don't reset if we're already in a phase - preserve state during transitions
  } else {
    console.log('📕 RepairModal closed - will reset on next open');
    // Reset only when closing
    setStep('video');
    setResolutionPhase('question');
    setShowVideoRecorder(false);
    setShowPhotoCapture(false);
    setVideos([]);
    setRepairPhotos([]);
    setUploading(false);
    setAnswering(false);
    setSubmitting(false);
    setTransitioning(false);
  }
}, [isOpen]);
```

**Comportement**:
- ✅ Modal s'ouvre → États préservés
- ✅ Transitions internes → États préservés
- ✅ Modal se ferme → Reset complet pour next time

---

## 📊 Flow Attendu Maintenant

### User Flow Normal

```
1. Modal ouvre (isOpen=true)
   Console: 📖 RepairModal opened - initializing state
   
2. User enregistre vidéo
   Console: 🔄 State changed: { step: 'resolution', resolutionPhase: 'question' }
   
3. User clique "✅ OUI"
   Console: 🎯 handleResolutionStart called
   Console: 🔄 State changed: { resolutionPhase: 'photos' }  ← Reste 'photos'!
   Console: 📸 handleStartPhotoCapture called
   Console: 🔄 State changed: { showPhotoCapture: true }     ← Reste true!
   
4. PhotoCapture monte
   Console: 📸 PhotoCapture: Component mounted
   
5. Camera access
   Console: 📸 Camera access granted
   
✅ PhotoCapture visible et fonctionnel
```

---

### Si Bug Persiste

```
Console devrait montrer:
🔄 State changed: { resolutionPhase: 'photos', showPhotoCapture: true }
🔄 State changed: { resolutionPhase: 'question', showPhotoCapture: false }  ← Reset!
```

**Ça voudrait dire**: Quelque chose d'AUTRE reset les états (parent re-render)

---

## 🧪 Test Instructions

### 1. Reproduire le Flow

1. DevMode activé
2. Console ouverte (F12)
3. Créer incident → Phase réparation
4. Enregistrer vidéo (ou skip avec debug)
5. **Cliquer "✅ OUI"**

### 2. Observer Console

**Devrait voir** (dans l'ordre):
```
🎯 RepairModal: handleResolutionStart called
  └─ Current repairPhotos.length: 0
  └─ Setting resolutionPhase to: photos
🔄 RepairModal state changed: { resolutionPhase: 'photos' }
  └─ No existing photos, opening PhotoCapture
📸 RepairModal: handleStartPhotoCapture called
🔄 RepairModal state changed: { showPhotoCapture: true }
📸 PhotoCapture: Component mounted
```

**Si tu vois**:
```
🔄 RepairModal state changed: { resolutionPhase: 'photos' }
🔄 RepairModal state changed: { resolutionPhase: 'question' }  ← RESET!
```

→ Il y a un parent qui force le reset, il faut investiguer InterventionView

### 3. Vérifier Debug Panel

Après clic "✅ OUI", debug panel devrait montrer:
```
resolutionPhase: photos  ← PAS 'question'!
showPhotoCapture: true   ← PAS 'false'!
```

---

## 🔍 Si Ça Ne Marche Toujours Pas

### Hypothèse Alternative: Parent Force Reset

Si les logs montrent un reset après setState, c'est que:

1. **InterventionView** ou parent re-render
2. Force le RepairModal à unmount/remount
3. Ou passe de nouvelles props qui reset état

**Next Step**: Vérifier InterventionView pour voir comment RepairModal est rendu

---

## 📝 Changements Appliqués

### Fichier: `components/modals/RepairModal.tsx`

**Imports**:
```typescript
import { useState, useEffect } from 'react';  // Ajouté useEffect
```

**useEffect #1** - State Logging:
```typescript
useEffect(() => {
  console.log('🔄 RepairModal state changed:', { ... });
}, [step, resolutionPhase, showPhotoCapture, isOpen]);
```

**useEffect #2** - Lifecycle Management:
```typescript
useEffect(() => {
  if (isOpen) {
    console.log('📖 RepairModal opened');
  } else {
    console.log('📕 RepairModal closed - resetting');
    // Reset all states
  }
}, [isOpen]);
```

---

## 🎯 Résultats Attendus

### Avant Fix ❌

```
User: Clique "OUI"
  ↓ resolutionPhase='photos' pendant 1ms
  ↓ RESET → resolutionPhase='question'
  ↓ showPhotoCapture=false
  ↓ Flash crash
```

### Après Fix ✅

```
User: Clique "OUI"
  ↓ resolutionPhase='photos' PERSISTE
  ↓ showPhotoCapture=true PERSISTE
  ↓ PhotoCapture monte et reste
  ↓ Camera s'ouvre
  ↓ User peut prendre photos
```

---

## 📋 Checklist Validation

Après test, vérifier:

- [ ] Console montre "🔄 State changed" avec `resolutionPhase: 'photos'`
- [ ] Aucun reset vers 'question' après
- [ ] Debug panel montre `resolutionPhase: photos`
- [ ] Debug panel montre `showPhotoCapture: true`
- [ ] PhotoCapture monte (log "Component mounted")
- [ ] Camera permission demandée
- [ ] PhotoCapture reste visible (pas de flash)

---

## 🚀 Next Steps

### Si Ça Marche ✅

1. Tester flow complet end-to-end
2. Retirer logs debug si désiré
3. Mark as resolved

### Si Ça Ne Marche Pas ❌

**Basé sur logs console**:

#### Scénario A: États persistent mais PhotoCapture ne monte pas
→ Problème render conditionnel (Option B: séparer modals)

#### Scénario B: États se reset quand même
→ Investiguer InterventionView parent component

#### Scénario C: Camera permission issue
→ Guide user pour settings browser

---

**Status**: ✅ Fix appliqué avec useEffect lifecycle  
**Expected**: États persistent pendant transitions  
**Test**: Reproduce flow et observer logs console
