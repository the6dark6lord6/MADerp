# ✅ ArrivalModal - Fix Sortie PhotoCapture

**Date**: 2025-11-21  
**Fichier modifié**: `components/modals/ArrivalModal.tsx`

---

## 🐛 Problème

Pendant la prise de photos dans ArrivalModal:
- PhotoCapture se ferme inopinément
- Retour au modal avant d'avoir fini
- Photos potentiellement perdues

---

## 🔍 Cause

Dans `handlePhotoCaptureComplete`, après upload des photos:
```typescript
// ❌ AVANT
setPhotos((prev) => [...prev, ...uploadedMedias]);
// Pas de setShowPhotoCapture(false) explicite!
```

**Problème**: PhotoCapture reste ouvert ou se comporte de manière imprévisible sans instruction explicite de fermeture après upload réussi.

---

## ✅ Solution

Ajouter `setShowPhotoCapture(false)` explicitement après upload (success ET erreur):

```typescript
// ✅ APRÈS
try {
  // ... upload logic ...
  setPhotos((prev) => [...prev, ...uploadedMedias]);
  setShowPhotoCapture(false); // Fermeture explicite après succès
} catch (error) {
  console.error('Error uploading photos:', error);
  alert('Erreur lors du téléversement des photos');
  setShowPhotoCapture(false); // Fermeture même en cas d'erreur
} finally {
  setUploading(false);
}
```

---

## 🔄 Flow Attendu

```
1. Ouvrir ArrivalModal
2. Clic "Prendre Photos arrivée"
   → setShowPhotoCapture(true)
   → Return <PhotoCapture plein écran>

3. Prendre 4+ photos (VIN, Odomètre, etc.)
4. Clic "✅ Soumettre"
   → PhotoCapture.onPhotosComplete()
   → handlePhotoCaptureComplete()

5. Upload des photos
   → Pour chaque photo: uploadMedia()
   → Ajouter à état: setPhotos()
   → setShowPhotoCapture(false) ← FIX!

6. Retour au modal ArrivalModal
   → Photos visibles dans MediaManager
   → Peut soumettre ou prendre plus de photos
```

---

## 📋 Pattern: Gestion Fermeture Capture

**Règle**: Toujours fermer explicitement après `onComplete` callback

### Bon Pattern ✅

```typescript
const handleCaptureComplete = async (capturedItems) => {
  setUploading(true);
  try {
    // Upload logic
    const uploaded = await uploadItems(capturedItems);
    setItems(uploaded);
    setShowCapture(false); // ← Fermeture explicite
  } catch (error) {
    console.error(error);
    setShowCapture(false); // ← Même en erreur
  } finally {
    setUploading(false);
  }
};
```

### Application

**Modals avec PhotoCapture**:
- ✅ ArrivalModal - `setShowPhotoCapture(false)` ajouté
- ✅ RepairModal - `setShowPhotoCapture(false)` déjà présent
- ✅ FinalizationModal - `setShowPhotoCapture(false)` dans finally

**Modals avec VideoRecorder**:
- ✅ DiagnosticModal - `setShowRecorder(false)` présent
- ✅ RepairModal - `setShowVideoRecorder(false)` présent

---

## ✅ Changement Appliqué

**Fichier**: `components/modals/ArrivalModal.tsx`

**Ligne modifiée**: handlePhotoCaptureComplete

**Ajouté**:
```typescript
setShowPhotoCapture(false); // Après setPhotos (success)
setShowPhotoCapture(false); // Dans catch (error)
```

---

**Le bug de sortie inattendue dans ArrivalModal est maintenant corrigé!** 📸
