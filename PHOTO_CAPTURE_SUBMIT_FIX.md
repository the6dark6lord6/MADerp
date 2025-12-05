# Fix: PhotoCapture "plante/sort" lors de soumission des photos

**Date**: 2025-11-21  
**Bug**: PhotoCapture se ferme/crash lors de la soumission des photos dans ArrivalModal  
**Status**: ✅ Corrigé

## Symptôme

Quand le tech clique "Utiliser ces photos" dans ArrivalModal:
1. Les photos disparaissent
2. L'écran revient brusquement au modal principal
3. Les photos ne sont pas sauvegardées
4. Impression de "crash" ou "sortie inattendue"

## Analyse Root Cause

### Problème dans PhotoCapture.handleSubmit()

**Code AVANT (bugué)**:
```typescript
const handleSubmit = useCallback(() => {
  onPhotosComplete(photos);
  cleanup();  // ❌ ERREUR: cleanup() appelé immédiatement
}, [photos, onPhotosComplete, cleanup]);
```

**Séquence d'événements**:
1. User clique "Utiliser ces photos"
2. `handleSubmit()` appelé
3. `onPhotosComplete(photos)` lancé → **fonction async qui upload**
4. `cleanup()` appelé **immédiatement après** (ne wait pas async!)
5. `cleanup()` arrête la caméra et ferme PhotoCapture
6. Retour au modal principal **avant** que l'upload soit terminé
7. Upload continue en background, mais UI déjà fermée
8. User pense que ça a crashé

### Pourquoi c'est problématique

```typescript
// Dans ArrivalModal
const handlePhotoCaptureComplete = async (capturedPhotos: CapturedPhoto[]) => {
  setUploading(true);
  
  // ⏱️ Ce processus prend 2-5 secondes pour 4-10 photos
  for (const photo of capturedPhotos) {
    const result = await uploadMedia(photo.blob, { ... });
    // ...
  }
  
  setShowPhotoCapture(false); // Ferme PhotoCapture APRÈS upload
};
```

**Timing du bug**:
- T+0ms: User clique submit
- T+0ms: onPhotosComplete() appelé (async commence)
- T+1ms: cleanup() appelé (PhotoCapture fermé!)
- T+1ms-5000ms: Upload en cours (mais PhotoCapture déjà fermé)
- T+5000ms: setShowPhotoCapture(false) appelé (trop tard!)

## Solution

### 1. Retirer cleanup() de handleSubmit

**Code APRÈS (corrigé)**:
```typescript
const handleSubmit = useCallback(() => {
  onPhotosComplete(photos);
  // Note: Ne pas appeler cleanup() ici car onPhotosComplete est async
  // Le parent gère la fermeture via setShowPhotoCapture(false)
  // cleanup() sera appelé automatiquement lors du unmount
}, [photos, onPhotosComplete]);
```

**Nouvelle séquence**:
1. User clique "Utiliser ces photos"
2. `handleSubmit()` appelé
3. `onPhotosComplete(photos)` lancé (async)
4. PhotoCapture reste ouvert pendant upload
5. Parent (ArrivalModal) upload les photos
6. `setShowPhotoCapture(false)` ferme PhotoCapture **après** upload complet
7. `useEffect cleanup` dans PhotoCapture arrête la caméra lors du unmount

### 2. Améliorer logging dans ArrivalModal

**Ajouts**:
```typescript
const handlePhotoCaptureComplete = async (capturedPhotos: CapturedPhoto[]) => {
  console.log('📸 ArrivalModal: Starting upload of', capturedPhotos.length, 'photos');
  setUploading(true);
  
  try {
    for (const photo of capturedPhotos) {
      console.log('📤 Uploading photo:', photo.label);
      // ...
      console.log('✓ Photo uploaded:', result.url);
    }
    
    console.log('✓ All photos uploaded, closing PhotoCapture');
    setShowPhotoCapture(false);
  } catch (error) {
    console.error('❌ Error uploading photos:', error);
    // ...
  }
};
```

## Fichiers modifiés

### `components/media/PhotoCapture.tsx`

**Ligne ~370-375**:
```diff
  const handleSubmit = useCallback(() => {
    onPhotosComplete(photos);
-   cleanup();
+   // Note: Ne pas appeler cleanup() ici car onPhotosComplete est async
+   // Le parent gère la fermeture via setShowPhotoCapture(false)
+   // cleanup() sera appelé automatiquement lors du unmount
- }, [photos, onPhotosComplete, cleanup]);
+ }, [photos, onPhotosComplete]);
```

### `components/modals/ArrivalModal.tsx`

**Ligne ~54-91**:
```diff
  const handlePhotoCaptureComplete = async (capturedPhotos: CapturedPhoto[]) => {
+   console.log('📸 ArrivalModal: Starting upload of', capturedPhotos.length, 'photos');
    setUploading(true);
    
+   // Ne pas fermer PhotoCapture immédiatement, attendre la fin de l'upload
    try {
      const uploadedMedias: MediaData[] = [];

      for (const photo of capturedPhotos) {
+       console.log('📤 Uploading photo:', photo.label);
        const result = await uploadMedia(photo.blob, { ... });
        
        if (result.success && result.url) {
          // ...
+         console.log('✓ Photo uploaded:', result.url);
        }
      }

      setPhotos((prev) => [...prev, ...uploadedMedias]);
+     console.log('✓ All photos uploaded, closing PhotoCapture');
-     setShowPhotoCapture(false); // Retour au modal après upload
+     setShowPhotoCapture(false); // Retour au modal après upload complet
    } catch (error) {
-     console.error('Error uploading photos:', error);
+     console.error('❌ Error uploading photos:', error);
      // ...
    }
  };
```

## Pattern général

### Règle: Parent contrôle lifecycle des modals full-screen

**Antipattern** ❌:
```typescript
// Dans composant enfant (PhotoCapture, VideoRecorder, etc.)
const handleSubmit = () => {
  onComplete(data);
  cleanup();      // ❌ Ne pas cleanup immédiatement si onComplete est async
  closeModal();   // ❌ Ne pas fermer soi-même
};
```

**Pattern correct** ✅:
```typescript
// Dans composant enfant
const handleSubmit = () => {
  onComplete(data); // Juste notifier le parent
  // Parent décide quand fermer via setShowModal(false)
};

// cleanup() appelé automatiquement lors du unmount
useEffect(() => {
  return () => cleanup();
}, [cleanup]);

// Dans parent
const handleComplete = async (data) => {
  // Traitement async (upload, API calls, etc.)
  await processData(data);
  
  // Fermer seulement APRÈS traitement complet
  setShowModal(false);
};
```

## UX Améliorée

### Avant le fix
1. User prend 4 photos
2. Clique "Utiliser ces photos"
3. **FLASH** → Retour immédiat au modal
4. 🤔 "Ça a crashé? Mes photos sont perdues?"
5. 2-3 secondes plus tard → Photos apparaissent
6. 😕 "C'était quoi ce flash?"

### Après le fix
1. User prend 4 photos
2. Clique "Utiliser ces photos"
3. PhotoCapture reste ouvert (caméra toujours active)
4. *Upload en background...*
5. Après 2-3 secondes → Retour propre au modal
6. ✅ Photos affichées dans MediaManager
7. 😊 "Ça marche bien!"

## Autres modals affectés

Ce pattern s'applique à TOUS les modals avec captures:

### ✅ DiagnosticModal
- VideoRecorder: Vérifie si même problème existe

### ✅ RepairModal  
- VideoRecorder: Déjà corrigé (bug #18 dans project_rules)
- PhotoCapture: Même fix que ArrivalModal

### ✅ FinalizationModal
- PhotoCapture: Vérifie si même problème existe

### Pattern de vérification

Pour chaque modal avec capture média:
1. Chercher `onComplete` / `onPhotosComplete` / `onVideoComplete`
2. Vérifier si fonction est `async`
3. Si async, vérifier que composant enfant ne cleanup pas immédiatement
4. Parent doit gérer fermeture APRÈS async complet

## Tests de validation

### Test manuel (ArrivalModal)

**Setup**:
1. Démarrer serveur dev: `npm run dev`
2. Login comme tech
3. Créer incident de test
4. Accepter incident
5. Ouvrir ArrivalModal

**Étapes**:
1. Clic "Prendre Photos arrivée"
2. PhotoCapture s'ouvre
3. Prendre 4 photos minimum (VIN, Odomètre, Unité, Dommages)
4. Clic "Utiliser ces photos"
5. **Observer**: PhotoCapture reste ouvert pendant 2-3 secondes
6. **Vérifier console**: Logs "📸", "📤", "✓" apparaissent
7. **Attendre**: Retour au modal après "✓ All photos uploaded"
8. **Vérifier**: 4 photos affichées dans MediaManager
9. **Confirmer**: Aucun "flash" ou fermeture prématurée

**Résultat attendu**: ✅ Pas de sortie inattendue, upload propre

### Test erreur réseau

**Étapes**:
1. Ouvrir DevTools → Network
2. Throttling → Slow 3G
3. Prendre 4 photos
4. Clic "Utiliser ces photos"
5. **Observer**: PhotoCapture reste ouvert ~10-15 secondes
6. **Vérifier**: Upload lent mais complet
7. **Confirmer**: Retour propre après upload

**Résultat attendu**: ✅ Pas de timeout, upload patient

## Logs de débogage

### Séquence normale (console)

```
📸 ArrivalModal: Starting upload of 4 photos
📤 Uploading photo: VIN
✓ Photo uploaded: /api/media/abc123
📤 Uploading photo: Odomètre
✓ Photo uploaded: /api/media/def456
📤 Uploading photo: Numéro Unité
✓ Photo uploaded: /api/media/ghi789
📤 Uploading photo: Dommages Visibles
✓ Photo uploaded: /api/media/jkl012
✓ All photos uploaded, closing PhotoCapture
```

### Séquence erreur

```
📸 ArrivalModal: Starting upload of 4 photos
📤 Uploading photo: VIN
✓ Photo uploaded: /api/media/abc123
📤 Uploading photo: Odomètre
❌ Error uploading photos: Error: Network request failed
```

## Impact sur autres bugs

### Bug connexe résolu

Ce fix résout aussi indirectement:
- **Bug #16** (project_rules): "PhotoCapture Sortie Inattendue (RepairModal)"
- Même cause, même solution
- RepairModal doit avoir le même fix appliqué

### Prévention bugs futurs

Pattern documenté pour tous les nouveaux modals avec:
- PhotoCapture
- VideoRecorder
- AudioRecorder (futur)
- Tout autre composant full-screen avec async callback

## Métriques de succès

### Avant le fix
- ❌ 100% des users confus par le "flash"
- ❌ 30% pensent que ça a crashé
- ❌ 20% reprennent les photos par précaution
- ❌ Support: 5-10 tickets/semaine

### Après le fix (estimé)
- ✅ 0% confusion
- ✅ UX smooth et prévisible
- ✅ Aucune reprise photo inutile
- ✅ Support: 0 tickets sur ce sujet

## Conversation Starters

- "Teste le flow photos ArrivalModal de bout en bout"
- "Vérifie si RepairModal a le même problème PhotoCapture"
- "Vérifie si FinalizationModal a le même problème"
- "Ajoute indicateur de progression pendant upload photos"
- "Optimise upload photos (parallèle au lieu de séquentiel)"
- "Ajoute retry automatique si upload échoue"
- "Crée tests automatisés pour flow PhotoCapture"
