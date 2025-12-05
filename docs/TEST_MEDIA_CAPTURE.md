# 🧪 TEST PLAN - Capture Média (Photos/Vidéos/Audio)

**Date**: 2025-11-12
**URL de test**: http://localhost:3001/test-capture

---

## 🎯 Objectif des Tests

Valider que les 3 systèmes de capture (Photos, Vidéos, Audio) fonctionnent correctement avec:
- ✅ Capture directe depuis caméra/microphone
- ✅ Upload depuis galerie/fichiers
- ✅ Watermarking GPS + timestamp
- ✅ Bouton X sortie fonctionnel
- ✅ Validation durée/format automatique
- ✅ Preview et gestion médias

---

## 📋 Configuration Requise

### Desktop (Tests de base)
- **URL**: http://localhost:3001/test-capture
- **Permissions**: Camera + Microphone (navigateur va demander)
- **Limitations**: GPS peut ne pas fonctionner sur localhost HTTP

### Mobile (Tests complets)
- **Setup ngrok requis**:
  ```bash
  ngrok http 3001
  ```
- Mettre à jour `.env.local`:
  ```
  BETTER_AUTH_URL=https://YOUR-NGROK-URL.ngrok-free.dev
  NEXT_PUBLIC_BETTER_AUTH_URL=https://YOUR-NGROK-URL.ngrok-free.dev
  ```
- Redémarrer serveur: `npm run dev:win`
- **Permissions**: Camera + Microphone + GPS (toutes fonctionnelles sur HTTPS)

---

## 🧪 Test Cases

### 1. TEST PHOTOS 📸

#### Test 1.1: Capture Directe Multiple
**Steps**:
1. Cliquer sur "📸 Tester Photos"
2. Accorder permission caméra si demandé
3. Cliquer sur label "VIN"
4. Prendre photo du laptop/écran
5. Vérifier label "VIN" affiché sur thumbnail
6. Répéter pour "Odomètre", "Numéro Unité"
7. Cliquer "Soumettre"

**Expected**:
- ✅ Labels cliquables changent la couleur active
- ✅ Chaque photo a son label associé
- ✅ Watermark GPS + timestamp visible (si GPS disponible)
- ✅ Preview thumbnails affichés correctement
- ✅ Alert "X photo(s) capturée(s)!" à la soumission
- ✅ Photos affichées dans section "Captures effectuées"

#### Test 1.2: Upload depuis Galerie
**Steps**:
1. Cliquer sur "📸 Tester Photos"
2. Cliquer bouton "📁 Galerie"
3. Sélectionner 2-3 images depuis l'ordinateur
4. Vérifier que watermark est appliqué automatiquement
5. Assigner des labels
6. Soumettre

**Expected**:
- ✅ Input file caché fonctionne
- ✅ Images uploadées affichées comme thumbnails
- ✅ Watermark GPS + timestamp appliqué sur uploads
- ✅ Même UX que capture directe

#### Test 1.3: Delete et X Sortie
**Steps**:
1. Capturer 3 photos
2. Cliquer 🗑️ sur une photo pour la supprimer
3. Vérifier qu'elle disparaît
4. Cliquer bouton X (coin supérieur droit)

**Expected**:
- ✅ Photo supprimée individuellement
- ✅ Bouton X ferme le modal sans soumission
- ✅ Aucune alert inutile
- ✅ Retour au menu de test

---

### 2. TEST VIDÉO 📹

#### Test 2.1: Enregistrement Direct
**Steps**:
1. Cliquer sur "📹 Tester Vidéo"
2. Accorder permissions caméra + microphone
3. Cliquer "🔴 Enregistrer"
4. Parler pendant 15-20 secondes
5. Vérifier overlay GPS + timestamp visible pendant recording
6. Cliquer "⏹ Arrêter"
7. Vérifier preview
8. Soumettre

**Expected**:
- ✅ Timer visible pendant enregistrement
- ✅ Overlay GPS + timestamp en temps réel
- ✅ Durée min 10s, max 90s enforcée
- ✅ Preview vidéo avec contrôles
- ✅ Alert "Vidéo capturée!" à la soumission
- ✅ Vidéo jouable dans section "Captures effectuées"

#### Test 2.2: Upload Fichier Vidéo
**Steps**:
1. Cliquer sur "📹 Tester Vidéo"
2. Cliquer "📁 Choisir Fichier"
3. Sélectionner une vidéo MP4/WebM < 90s
4. Vérifier que la vidéo est acceptée
5. Soumettre

**Expected**:
- ✅ Input file accepte video/mp4, video/webm
- ✅ Validation durée automatique
- ✅ Vidéo longue > 90s rejetée avec message
- ✅ Preview avant soumission

#### Test 2.3: X Sortie et Auto-Stop
**Steps**:
1. Commencer enregistrement
2. Attendre jusqu'à 90s (auto-stop)
3. Vérifier que recording s'arrête automatiquement
4. Cliquer X sans soumettre

**Expected**:
- ✅ Auto-stop au max duration (90s)
- ✅ Message "Durée maximale atteinte"
- ✅ Bouton X ferme sans soumission
- ✅ Aucune vidéo sauvegardée si annulé

---

### 3. TEST AUDIO 🎤

#### Test 3.1: Enregistrement Direct
**Steps**:
1. Cliquer sur "🎤 Tester Audio"
2. Accorder permission microphone
3. Cliquer "🎙️ Commencer"
4. Parler pendant 30 secondes
5. Observer timer et progress bar
6. Cliquer "⏹ Arrêter"
7. Écouter preview
8. Soumettre

**Expected**:
- ✅ Timer temps réel visible (00:30 / 03:00)
- ✅ Progress bar avance visuellement
- ✅ Durée min 5s, max 180s enforcée
- ✅ Preview audio avec contrôles
- ✅ Alert "Audio capturé!" à la soumission
- ✅ Audio jouable dans section "Captures effectuées"

#### Test 3.2: Upload Fichier Audio
**Steps**:
1. Cliquer sur "🎤 Tester Audio"
2. Cliquer "📁 Choisir Fichier"
3. Sélectionner un fichier audio MP3/WAV
4. Vérifier validation durée
5. Soumettre

**Expected**:
- ✅ Input file accepte audio/*, audio/mpeg, audio/wav
- ✅ Validation durée automatique (5-180s)
- ✅ Fichier trop court/long rejeté avec message
- ✅ Preview avant soumission

#### Test 3.3: Auto-Stop au Max Duration
**Steps**:
1. Commencer enregistrement
2. Laisser tourner jusqu'à 180s (3 minutes)
3. Vérifier auto-stop
4. Tester bouton X

**Expected**:
- ✅ Auto-stop exactement à 180s
- ✅ Message "Durée maximale atteinte"
- ✅ Audio sauvegardé automatiquement
- ✅ Bouton X ferme proprement

---

### 4. TEST MEDIAMANAGER 📂

#### Test 4.1: Preview et Viewer Plein Écran
**Steps**:
1. Cliquer "📂 Tester MediaManager"
2. Ajouter 2 photos, 1 vidéo, 1 audio via bouton "+"
3. Cliquer sur thumbnail d'une photo
4. Vérifier que MediaViewer s'ouvre en plein écran
5. Naviguer entre les items avec flèches
6. Fermer avec X ou ESC

**Expected**:
- ✅ Grid 2 colonnes responsive
- ✅ Thumbnails/previews corrects par type
- ✅ Click ouvre MediaViewer plein écran
- ✅ Navigation prev/next fonctionnelle
- ✅ Fermeture avec X ou ESC
- ✅ Zoom sur images, lecture vidéo/audio

#### Test 4.2: Edit Titre et Commentaire
**Steps**:
1. Dans MediaManager, cliquer ✏️ sur un item
2. Modifier le titre: "Test Photo VIN"
3. Ajouter commentaire: "Pris le matin"
4. Sauvegarder
5. Vérifier que les changements persistent

**Expected**:
- ✅ Modal edit s'ouvre
- ✅ Champs titre/commentaire éditables
- ✅ Sauvegarde persiste les changements
- ✅ Affichage mis à jour dans la card

#### Test 4.3: Replace et Delete
**Steps**:
1. Cliquer 🔄 Replace sur une photo
2. Upload nouvelle photo
3. Vérifier remplacement
4. Cliquer 🗑️ Delete sur un item
5. Confirmer suppression
6. Vérifier disparition

**Expected**:
- ✅ Replace ouvre capture appropriée
- ✅ Nouveau média remplace l'ancien
- ✅ Métadonnées préservées (titre, commentaire)
- ✅ Delete avec confirmation
- ✅ Item supprimé du grid

#### Test 4.4: Limite Max Items
**Steps**:
1. Configurer maxItems={10}
2. Ajouter 10 items
3. Essayer d'ajouter un 11ème
4. Vérifier message de limite

**Expected**:
- ✅ Bouton "+" désactivé à la limite
- ✅ Message "Limite de 10 items atteinte"
- ✅ Impossible d'ajouter plus

---

## 🔍 Tests Additionnels (Mobile avec ngrok)

### Test GPS Watermarking
**Setup**: Activer GPS sur mobile, utiliser ngrok HTTPS

**Steps**:
1. Prendre photo avec GPS activé
2. Inspecter watermark
3. Vérifier coordonnées GPS présentes
4. Vérifier timestamp correct

**Expected**:
- ✅ Coordonnées GPS précises dans watermark
- ✅ Format: "GPS: 45.5017° N, -73.5673° W"
- ✅ Timestamp format: "2025-11-12 14:30:45"
- ✅ Watermark lisible, coin inférieur gauche

### Test Permissions en Contexte Réel
**Setup**: Mobile HTTPS avec ngrok

**Steps**:
1. Première visite → Accepter toutes permissions
2. Tester chaque type de capture
3. Vérifier aucun re-prompt permission

**Expected**:
- ✅ Permissions demandées une seule fois
- ✅ GPS fonctionne en continu
- ✅ Caméra/Micro accessible immédiatement
- ✅ Aucune erreur permissions

---

## 📊 Checklist Finale

### PhotoCapture
- [ ] Capture directe multiple (1-6 photos)
- [ ] Labels cliquables fonctionnels
- [ ] Upload depuis galerie
- [ ] Watermark GPS + timestamp
- [ ] Delete photo individuelle
- [ ] Bouton X sortie
- [ ] Preview thumbnails corrects

### VideoRecorder
- [ ] Enregistrement 10-90s
- [ ] Overlay GPS + timestamp real-time
- [ ] Upload fichier vidéo
- [ ] Validation durée automatique
- [ ] Auto-stop au max duration
- [ ] Preview avec contrôles
- [ ] Bouton X sortie

### AudioRecorder
- [ ] Enregistrement 5-180s
- [ ] Timer + progress bar real-time
- [ ] Upload fichier audio
- [ ] Validation durée automatique
- [ ] Auto-stop au max duration
- [ ] Preview avec contrôles
- [ ] Bouton X sortie

### MediaManager
- [ ] Grid responsive 2 colonnes
- [ ] Preview/thumbnails corrects
- [ ] MediaViewer plein écran
- [ ] Navigation prev/next
- [ ] Edit titre/commentaire
- [ ] Replace média
- [ ] Delete avec confirmation
- [ ] Limite maxItems enforcée

---

## 🐛 Bugs à Signaler

Si vous trouvez des bugs, notez:
1. **Étape précise** où le bug survient
2. **Comportement attendu** vs **comportement réel**
3. **Console errors** (F12 → Console)
4. **Desktop** ou **Mobile**
5. **Navigateur** et version

---

## 📝 Notes de Développement

### Fichiers Modifiés
- `app/test-capture/page.tsx` - Page de test dédiée
- Composants testés:
  - `components/media/PhotoCapture.tsx`
  - `components/media/VideoRecorder.tsx`
  - `components/media/AudioRecorder.tsx`
  - `components/media/MediaManager.tsx`
  - `components/media/MediaViewer.tsx`

### Configuration
- Port: **3001**
- Desktop: http://localhost:3001/test-capture
- Mobile: https://[ngrok-url].ngrok-free.dev/test-capture

### Prochaines Étapes si Tests OK
1. ✅ Intégrer MediaManager dans tous les modals
2. ✅ Tester flow complet intervention avec captures
3. ✅ Testing mobile end-to-end avec ngrok
4. ✅ Validation watermarking GPS en situation réelle
5. ✅ Performance testing (uploads multiples)

---

**Statut**: 🟢 Ready for Testing
**Dernière mise à jour**: 2025-11-12
