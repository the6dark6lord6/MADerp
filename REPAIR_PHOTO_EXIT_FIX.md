# ✅ Fix RepairModal - PhotoCapture Sortie Inattendue

**Date**: 2025-11-21  
**Fichier modifié**: `components/modals/RepairModal.tsx`

---

## 🐛 Problème

**Symptôme**: Pendant la prise de photos de réparation, PhotoCapture se ferme tout seul et retourne au modal sans raison apparente.

**Impact**: L'utilisateur perd ses photos en cours et doit recommencer.

---

## 🔍 Cause Racine

Dans `RepairModal.tsx`, la fonction `handlePhotoCaptureCancel` contenait une logique automatique:

```typescript
// ❌ AVANT (bug)
const handlePhotoCaptureCancel = () => {
  setMediaState('idle');
  if (resolutionPhase === 'photos' && repairPhotos.length === 0) {
    setResolutionPhase('question');  // ← Retour forcé!
  }
};
```

**Problème**: Si PhotoCapture appelle `onCancel()` pour n'importe quelle raison (erreur temporaire, événement interne, etc.), ça déclenchait automatiquement un retour à la phase "question", fermant ainsi PhotoCapture.

---

## ✅ Solution

Enlever la logique automatique de retour. L'utilisateur doit décider explicitement de retourner:

```typescript
// ✅ APRÈS (fix)
const handlePhotoCaptureCancel = () => {
  setMediaState('idle');
  // Ne pas retourner automatiquement à la question
  // Laisser l'utilisateur dans la phase photos
};
```

**Comportement après fix**:
- Si l'utilisateur annule → Retour au modal avec la phase photos active
- Il peut voir les photos déjà prises
- Il peut cliquer "Prendre Photos" à nouveau s'il veut continuer
- Il peut cliquer "Retour" pour revenir à la question manuellement (bouton existant)

---

## 🔄 Comparaison avec ArrivalModal (qui fonctionne)

### ArrivalModal (référence ✅):
```typescript
const handlePhotoCaptureCancel = () => {
  setShowPhotoCapture(false);  // Simple - retour au modal
};
```

### FinalizationModal (référence ✅):
```typescript
const handlePhotoCaptureCancel = () => {
  setShowPhotoCapture(false);  // Simple - retour au modal
};
```

### RepairModal AVANT (cassé ❌):
```typescript
const handlePhotoCaptureCancel = () => {
  setMediaState('idle');
  if (resolutionPhase === 'photos' && repairPhotos.length === 0) {
    setResolutionPhase('question');  // Logique complexe!
  }
};
```

### RepairModal APRÈS (fixé ✅):
```typescript
const handlePhotoCaptureCancel = () => {
  setMediaState('idle');
  // Simple comme les autres!
};
```

---

## 📋 Pattern: Keep It Simple

**Règle**: La fonction `onCancel` de PhotoCapture/VideoRecorder doit **SEULEMENT** fermer le capture et retourner au modal parent.

**Ne PAS**:
- ❌ Changer automatiquement de phase/étape
- ❌ Réinitialiser des données
- ❌ Prendre des décisions complexes basées sur l'état

**Faire**:
- ✅ Fermer le capture (retour au modal)
- ✅ Laisser l'utilisateur décider de la suite
- ✅ Offrir des boutons explicites pour navigation

---

## 🧪 Tests

### Test 1: Annulation pendant capture
1. Cliquer "✅ OUI" → Phase photos
2. Cliquer "Prendre Photos après réparation"
3. PhotoCapture s'ouvre
4. Prendre 1 photo
5. **Cliquer X (annuler)**
6. ✅ **Vérifier**: Retour au modal phase photos
7. ✅ **Vérifier**: La photo prise est visible dans MediaManager
8. ✅ **Vérifier**: Peut cliquer "Prendre Photos" à nouveau

### Test 2: Compléter normalement
1. Phase photos active
2. Cliquer "Prendre Photos après réparation"
3. Prendre 3+ photos
4. Cliquer "✅ Soumettre"
5. ✅ **Vérifier**: Retour au modal avec toutes les photos
6. ✅ **Vérifier**: Peut soumettre la réparation

### Test 3: Navigation retour
1. Phase photos avec 0 photos
2. Ne PAS ouvrir PhotoCapture
3. Cliquer bouton "Retour" (grid en bas)
4. ✅ **Vérifier**: Retour à la question "Problème réglé?"

---

## 🎯 Flow Correct (après fix)

```
Question "Problème réglé?"
    ↓
Clic "✅ OUI"
    ↓
Phase Photos (MediaManager visible)
    ↓
Clic "Prendre Photos"
    ↓
PhotoCapture plein écran
    ↓
Prendre photos...
    ↓
Soumettre OU Annuler
    ↓
Retour Phase Photos (photos visibles)
    ↓
[Retour] ou [Confirmer Réparation]
```

---

## 💡 Pourquoi ça marchait dans ArrivalModal?

ArrivalModal utilise un état `showPhotoCapture` simple et fait un **early return** complet:

```typescript
if (showPhotoCapture) {
  return <PhotoCapture ... />;
}

return <BaseModal>...</BaseModal>;
```

**Pas de logique conditionnelle complexe** - juste afficher/cacher.

RepairModal utilise des **phases multiples** (`question` vs `photos`) avec de la logique dans `handlePhotoCaptureCancel`, ce qui a causé le bug.

---

## ✅ Changements Appliqués

**Fichier**: `components/modals/RepairModal.tsx`

**Ligne modifiée**: handlePhotoCaptureCancel (ligne ~162)

**Changement**:
- Enlever condition `if (resolutionPhase === 'photos' && repairPhotos.length === 0)`
- Garder seulement `setMediaState('idle')`

---

**Le bug de sortie inattendue est maintenant corrigé!** 📸
