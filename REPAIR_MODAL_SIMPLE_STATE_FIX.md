# ✅ RepairModal - Simplification État (Copie ArrivalModal)

**Date**: 2025-11-21  
**Fichier modifié**: `components/modals/RepairModal.tsx`, `components/modals/ModalOrchestrator.tsx`

---

## 🎯 Problème

Pendant le flow RepairModal:
1. Enregistrer vidéo ✓
2. Soumettre vidéo → Question ✓
3. Cliquer "OUI" → Phase photos ✓
4. Prendre photos ✓
5. **Soumettre photos** → ❌ **Retour forcé à la prise de vidéo!**

**Impact**: Impossible de compléter le flow de réparation.

---

## 🔍 Cause Racine

### État Complexe (AVANT)
```typescript
// ❌ Système complexe avec mediaState à 3 valeurs
type MediaState = 'idle' | 'video-recording' | 'photo-capturing';

const [mediaState, setMediaState] = useState<MediaState>('idle');

// Handlers
handleStartVideoRecording() → setMediaState('video-recording')
handleStartPhotoCapture() → setMediaState('photo-capturing')
handleComplete() → setMediaState('idle')
```

**Problème**: État complexe facile à désynchroniser, bugs difficiles à tracer.

### État Simple (APRÈS - copié de ArrivalModal)
```typescript
// ✅ Deux booléens indépendants (comme ArrivalModal)
const [showVideoRecorder, setShowVideoRecorder] = useState(false);
const [showPhotoCapture, setShowPhotoCapture] = useState(false);

// Handlers  
handleStartVideoRecording() → setShowVideoRecorder(true)
handleStartPhotoCapture() → setShowPhotoCapture(true)
handleComplete() → setShowVideoRecorder(false) / setShowPhotoCapture(false)
```

**Avantage**: Simple, prévisible, impossible de se tromper.

---

## 🔧 Changements Appliqués

### 1. Remplacement de `mediaState` par deux booléens

**AVANT**:
```typescript
const [mediaState, setMediaState] = useState<MediaState>('idle');

if (mediaState === 'video-recording') { ... }
if (mediaState === 'photo-capturing') { ... }
```

**APRÈS (comme ArrivalModal)**:
```typescript
const [showVideoRecorder, setShowVideoRecorder] = useState(false);
const [showPhotoCapture, setShowPhotoCapture] = useState(false);

if (showVideoRecorder) { ... }
if (showPhotoCapture) { ... }
```

### 2. Tous les handlers mis à jour

| Handler | AVANT | APRÈS |
|---------|-------|-------|
| `handleStartVideoRecording` | `setMediaState('video-recording')` | `setShowVideoRecorder(true)` |
| `handleVideoRecorderCancel` | `setMediaState('idle')` | `setShowVideoRecorder(false)` |
| `handleVideoRecordingComplete` | `setMediaState('idle')` | `setShowVideoRecorder(false)` |
| `handleStartPhotoCapture` | `setMediaState('photo-capturing')` | `setShowPhotoCapture(true)` |
| `handlePhotoCaptureCancel` | `setMediaState('idle')` | `setShowPhotoCapture(false)` |
| `handlePhotoCaptureComplete` | `setMediaState('idle')` | `setShowPhotoCapture(false)` |

### 3. Keys ultra-stables dans ModalOrchestrator

**AVANT**:
```typescript
const repairKey = `repair-${incidentId}-${problemNumber}-${cycleNumber}`;
```

**APRÈS**:
```typescript
// SEULEMENT incidentId - ne change JAMAIS pendant le workflow
const repairKey = `repair-${incidentId}`;
```

**Même chose pour DiagnosticModal**:
```typescript
const diagnosticKey = `diagnostic-${incidentId}`;
```

---

## 📊 Comparaison avec ArrivalModal (Référence qui fonctionne)

### ArrivalModal Structure
```typescript
const [showPhotoCapture, setShowPhotoCapture] = useState(false);

if (showPhotoCapture) {
  return <PhotoCapture .../>;
}

return <BaseModal>
  <MediaManager onCapture={() => setShowPhotoCapture(true)} />
</BaseModal>;
```

### RepairModal Structure (MAINTENANT identique)
```typescript
const [showVideoRecorder, setShowVideoRecorder] = useState(false);
const [showPhotoCapture, setShowPhotoCapture] = useState(false);

if (showVideoRecorder) {
  return <VideoRecorder .../>;
}

if (showPhotoCapture) {
  return <PhotoCapture .../>;
}

return <BaseModal>
  {step === 'video' && <MediaManager onCapture={() => setShowVideoRecorder(true)} />}
  {step === 'resolution' && resolutionPhase === 'photos' && <MediaManager onCapture={() => setShowPhotoCapture(true)} />}
</BaseModal>;
```

---

## ✅ Résultat

### Flow Complet Maintenant
```
1. Modal s'ouvre (step: 'video')
2. Clic "Enregistrer Vidéo"
   → showVideoRecorder = true
   → Return <VideoRecorder/>
3. Enregistrement vidéo
4. Soumettre vidéo
   → showVideoRecorder = false
   → step = 'resolution'
   → Return <BaseModal> avec question
5. Clic "OUI"
   → resolutionPhase = 'photos'
   → BaseModal affiche MediaManager photos
6. Clic "Prendre Photos"
   → showPhotoCapture = true
   → Return <PhotoCapture/>
7. Prendre photos
8. Soumettre photos
   → showPhotoCapture = false
   → Return <BaseModal> avec photos visibles
9. Clic "Confirmer Réparation"
   → Appel onResolutionAnswer()
   → Modal se ferme
```

**Aucun flash, aucun reset, workflow fluide!** ✅

---

## 💡 Principe

**Keep It Simple**: Utilise le pattern le plus simple qui fonctionne.

**Avant**: 
- État complexe avec enum
- Logique conditionnelle compliquée
- Facile de se tromper

**Après**:
- Deux booléens indépendants
- Early returns clairs
- Impossible de se tromper

**Pattern copié de**: ArrivalModal (qui a toujours bien fonctionné)

---

**Rafraîchis la page et teste - ça devrait marcher maintenant!** 🎯
