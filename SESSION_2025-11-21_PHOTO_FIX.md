# Session 2025-11-21 - Fix PhotoCapture Sortie Inattendue

## Bug Critique Résolu

**Symptôme**: PhotoCapture se ferme/crash lors de soumission des photos dans ArrivalModal et RepairModal

**Root Cause**: 
- PhotoCapture.handleSubmit() appelait `cleanup()` immédiatement après `onPhotosComplete()`
- Mais `onPhotosComplete()` est async (upload prend 2-5 secondes)
- PhotoCapture se fermait avant la fin de l'upload → impression de crash

## Fixes Appliqués

### 1. PhotoCapture.tsx (ligne ~370)

**AVANT** ❌:
```typescript
const handleSubmit = useCallback(() => {
  onPhotosComplete(photos);
  cleanup(); // ❌ Fermeture immédiate!
}, [photos, onPhotosComplete, cleanup]);
```

**APRÈS** ✅:
```typescript
const handleSubmit = useCallback(() => {
  onPhotosComplete(photos);
  // cleanup() sera appelé automatiquement lors du unmount
}, [photos, onPhotosComplete]);
```

### 2. ArrivalModal.tsx (ligne ~53-91)

**Ajouts**:
- Logging détaillé pour debugging
- `setShowPhotoCapture(false)` APRÈS upload complet
- Messages console: 📸 📤 ✓ ❌

### 3. RepairModal.tsx (ligne ~125-165)

**Correction**:
- Déplacer `setShowPhotoCapture(false)` dans `finally` block
- Logging détaillé identique à ArrivalModal
- Fermeture propre après upload (succès ou erreur)

## Pattern Général

### Règle pour Modals avec Capture Média

**Composant enfant** (PhotoCapture, VideoRecorder):
```typescript
const handleSubmit = () => {
  onComplete(data); // Notifier parent
  // NE PAS cleanup() ici si onComplete est async
};

// cleanup() automatique lors du unmount
useEffect(() => {
  return () => cleanup();
}, [cleanup]);
```

**Composant parent** (ArrivalModal, RepairModal, etc.):
```typescript
const handleCaptureComplete = async (data) => {
  setUploading(true);
  try {
    await processData(data); // Upload async
  } finally {
    setUploading(false);
    setShowCapture(false); // Fermer APRÈS async
  }
};
```

## Fichiers Modifiés

1. ✅ `components/media/PhotoCapture.tsx` - Retiré cleanup() prématuré
2. ✅ `components/modals/ArrivalModal.tsx` - Logging + gestion fermeture
3. ✅ `components/modals/RepairModal.tsx` - Finally block + logging
4. ✅ `PHOTO_CAPTURE_SUBMIT_FIX.md` - Documentation complète

## Tests de Validation

### ArrivalModal
1. Créer incident → Accepter → Arrivée
2. Prendre 4 photos (VIN, Odomètre, Unité, Dommages)
3. Clic "Utiliser ces photos"
4. **Vérifier**: PhotoCapture reste ouvert 2-3 secondes pendant upload
5. **Vérifier**: Console logs 📸 📤 ✓
6. **Vérifier**: Retour propre au modal avec photos affichées

### RepairModal
1. Workflow jusqu'à phase Réparation
2. Répondre "OUI" à résolution
3. Prendre 3+ photos réparation
4. Clic "Utiliser ces photos"
5. **Vérifier**: Comportement identique à ArrivalModal

## UX Avant/Après

### Avant ❌
- Flash brusque → Retour modal
- Photos disparaissent temporairement
- User confus: "Ça a crashé?"
- Reprend photos par précaution

### Après ✅
- PhotoCapture reste ouvert pendant upload
- Logs console montrent progression
- Retour propre après upload complet
- User confiant que ça marche

## Status

✅ Bug critique résolu  
✅ Pattern documenté  
✅ Appliqué à ArrivalModal  
✅ Appliqué à RepairModal  
✅ FinalizationModal déjà correct (finally block)  

## Prochaines Étapes

- Tester flow E2E avec photos réelles
- Vérifier VideoRecorder pour même pattern
- Ajouter indicateur de progression pendant upload
- Optimiser upload (parallèle au lieu de séquentiel)
