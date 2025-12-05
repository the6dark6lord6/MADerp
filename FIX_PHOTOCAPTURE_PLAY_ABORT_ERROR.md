# 🔧 Fix: PhotoCapture play() AbortError

**Date**: 2025-11-22  
**Error**: `The play() request was interrupted because the media was removed from the document`  
**Cause**: PhotoCapture unmount pendant initialisation caméra  
**Solution**: Protection contre unmount + graceful exit  
**Status**: ✅ APPLIQUÉ

---

## 🐛 Erreur Console

```
AbortError: The play() request was interrupted 
because the media was removed from the document.
https://goo.gl/LdLk22
```

**Quand**: Lors du "flash crash" quand user clique "✅ OUI"

---

## 🔍 Cause Racine

### Séquence du Bug

```
1. RepairModal: handleResolutionStart()
   └─ setShowPhotoCapture(true)

2. PhotoCapture monte
   └─ requestCameraAccess() commence
       └─ getUserMedia() ✅
       └─ videoRef.current.srcObject = stream ✅
       └─ await videoRef.current.play() ⏳ EN COURS...

3. ❌ RepairModal re-render (multiple mounts bug)
   └─ PhotoCapture unmount
       └─ cleanup() stop stream
       └─ videoRef.current removed from DOM

4. ❌ play() throw AbortError
   └─ Promise reject
   └─ setState('error')
   └─ Mais composant n'existe plus!
```

**Résultat**: AbortError + crash + PhotoCapture ne s'affiche pas

---

## ✅ Solution Appliquée

### 1. Protéger play() Contre AbortError

**Avant**:
```typescript
await videoRef.current.play();
setState('ready');
```

**Après**:
```typescript
try {
  await videoRef.current.play();
} catch (playError) {
  // Ignore AbortError if component unmounted during play
  if (playError instanceof Error && playError.name === 'AbortError') {
    console.log('  └─ ⚠️ Play interrupted (component unmounting)');
    return; // Exit gracefully
  }
  throw playError; // Re-throw other errors
}

// Only update state if still mounted
if (isMountedRef.current) {
  setState('ready');
}
```

**Comportement**:
- ✅ Si AbortError → Log + exit gracefully (pas d'erreur console)
- ✅ Si autre erreur → Re-throw pour catch principal
- ✅ setState seulement si composant monté

---

### 2. Ajout isMountedRef Flag

**But**: Tracker si le composant est encore monté avant setState

```typescript
const isMountedRef = useRef(true);

useEffect(() => {
  console.log('📸 PhotoCapture: Component mounted');
  isMountedRef.current = true;
  
  return () => {
    console.log('📸 PhotoCapture: Component unmounting');
    isMountedRef.current = false;
    cleanup();
  };
}, [cleanup, ...]);
```

---

### 3. Protection setState Après Async

**Dans requestCameraAccess()**:
```typescript
// Only update state if component is still mounted
if (isMountedRef.current) {
  console.log('  └─ ✅ Camera access granted, stream ready');
  setState('ready');
} else {
  console.log('  └─ ⚠️ Component unmounted, skipping state update');
}
```

**Dans catch block**:
```typescript
if (isMountedRef.current) {
  setError('Impossible d\'accéder à la caméra...');
  setState('error');
}
```

---

## 📊 Flow Attendu Maintenant

### Scénario Normal (Succès)

```
1. PhotoCapture monte
   Console: 📸 Component mounted
   isMountedRef.current = true

2. requestCameraAccess()
   Console: 📸 Requesting camera access...
   Console:   └─ Calling getUserMedia...

3. getUserMedia() → stream OK
   videoRef.srcObject = stream

4. await play()
   ✅ Play complète normalement

5. Check isMountedRef.current
   ✅ true → setState('ready')
   Console:   └─ ✅ Camera access granted

6. PhotoCapture affiche camera preview ✅
```

---

### Scénario Unmount Pendant Init (Avant Bug)

```
1. PhotoCapture monte
2. requestCameraAccess() commence
3. await play() ⏳ en cours...
4. ❌ PhotoCapture unmount (re-render parent)
5. play() throw AbortError
6. ❌ CRASH - Console error
```

---

### Scénario Unmount Pendant Init (Après Fix)

```
1. PhotoCapture monte
   isMountedRef.current = true

2. requestCameraAccess() commence
3. await play() ⏳ en cours...
4. PhotoCapture unmount
   isMountedRef.current = false
   cleanup() stops stream

5. play() throw AbortError
   ✅ Catch AbortError
   Console: ⚠️ Play interrupted (component unmounting)
   ✅ return gracefully

6. Check isMountedRef.current
   ✅ false → Skip setState
   Console: ⚠️ Component unmounted, skipping state update

7. ✅ Pas d'erreur console
8. ✅ Pas de crash
```

---

## 🧪 Test Instructions

### 1. Refresh Page

Charger le nouveau code avec protections

### 2. Reproduire Flow

1. Phase réparation
2. Skip vidéo avec debug
3. **Clic "✅ OUI"**

### 3. Observer Console

**Si fix fonctionne**:
```
📖 RepairModal: Transition CLOSED → OPEN
🎯 handleResolutionStart called
📸 handleStartPhotoCapture called
📸 PhotoCapture: Component mounted
📸 Requesting camera access...
  └─ Calling getUserMedia...
  └─ ✅ Camera access granted, stream ready
```

**Pas d'AbortError!** ✅

**Si unmount rapide arrive encore**:
```
📸 Component mounted
📸 Requesting camera access...
  └─ ⚠️ Play interrupted (component unmounting)
  └─ ⚠️ Component unmounted, skipping state update
```

**Pas de crash, exit graceful** ✅

---

### 4. Vérifier PhotoCapture Reste Monté

**Si fix useRef des multiples mounts fonctionne**:
- PhotoCapture devrait monter UNE FOIS
- Rester monté
- Camera preview visible
- Pas de flash/crash

**Si multiple mounts persiste**:
- Voir logs multiples mounts
- Mais maintenant au moins pas d'AbortError
- Besoin continuer debugger parent re-renders

---

## 🎯 Résultats Attendus

### Console Propre

```
📖 RepairModal: Transition CLOSED → OPEN  ← 1x
🔄 State changed: { resolutionPhase: 'photos', showPhotoCapture: true }
📸 PhotoCapture: Component mounted
📸 Requesting camera access...
  └─ ✅ Camera access granted
```

**Pas d'erreur AbortError** ✅

---

### PhotoCapture Fonctionnel

- ✅ S'ouvre et reste ouvert
- ✅ Camera preview visible
- ✅ Peut capturer photos
- ✅ Pas de flash/crash

---

## 📝 Changements Appliqués

### Fichier: `components/media/PhotoCapture.tsx`

**Nouveau ref**:
```typescript
const isMountedRef = useRef(true);
```

**useEffect modifié**:
```typescript
useEffect(() => {
  isMountedRef.current = true;
  return () => {
    isMountedRef.current = false;
    cleanup();
  };
}, [...]);
```

**requestCameraAccess() protégé**:
```typescript
// Protect play() against AbortError
try {
  await videoRef.current.play();
} catch (playError) {
  if (playError.name === 'AbortError') {
    return; // Exit gracefully
  }
  throw playError;
}

// Protected setState
if (isMountedRef.current) {
  setState('ready');
}
```

---

## 🔗 Fixes Liés

Ce fix s'ajoute aux fixes précédents:

1. **RepairModal useRef transition tracking** - Réduit multiple mounts
2. **Transitioning flag** - Empêche double-click
3. **PhotoCapture AbortError protection** - Gère unmount gracefully ← CE FIX

**Ensemble**, ces 3 fixes devraient résoudre complètement le bug.

---

## 🚀 Next Steps

### Si Ça Marche ✅

1. Tester flow complet end-to-end
2. Retirer logs debug si désiré
3. Tester sur mobile/desktop
4. Mark issue as resolved

### Si Ça Ne Marche Pas ❌

**Check console pour**:
- Multiples "Component mounted" → Parent re-render encore
- Permission errors → Camera settings
- Autres erreurs → Investiguer

**Si multiple mounts persiste** → Option B: Séparer modals

---

**Status**: ✅ AbortError protection appliquée  
**Expected**: Pas d'erreur console, graceful handling unmounts  
**Test**: Full flow avec console ouverte
