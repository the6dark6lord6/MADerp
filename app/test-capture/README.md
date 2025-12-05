# 🧪 Page de Test - Capture Média

Cette page permet de tester isolément les 3 systèmes de capture média (Photos, Vidéos, Audio) ainsi que le MediaManager.

## 🌐 Accès

**Desktop**: http://localhost:3001/test-capture
**Mobile** (avec ngrok): https://[your-ngrok-url].ngrok-free.dev/test-capture

## 🎯 Fonctionnalités Testables

### 1. PhotoCapture 📸
- Capture multiple (1-6 photos)
- Labels cliquables (VIN, Odomètre, Unité, Dommage)
- Upload depuis galerie
- Watermark GPS + timestamp
- Delete photo individuelle
- Preview thumbnails
- Bouton X sortie

### 2. VideoRecorder 📹
- Enregistrement 10-90 secondes
- Overlay GPS + timestamp en temps réel
- Upload fichier vidéo
- Validation durée automatique
- Auto-stop au max duration
- Preview avec contrôles
- Bouton X sortie

### 3. AudioRecorder 🎤
- Enregistrement 5-180 secondes
- Timer temps réel (00:30 / 03:00)
- Progress bar visuelle
- Upload fichier audio
- Validation durée automatique
- Auto-stop au max duration
- Preview avec contrôles
- Bouton X sortie

### 4. MediaManager 📂
- Grid responsive 2 colonnes
- Preview/thumbnails par type
- MediaViewer plein écran
- Navigation prev/next
- Edit titre et commentaire
- Replace média
- Delete avec confirmation
- Limite maxItems (configurable)

## ⚠️ Permissions Requises

Le navigateur demandera accès à:
- 📷 **Caméra** (pour photos et vidéos)
- 🎤 **Microphone** (pour vidéos et audio)
- 📍 **GPS** (pour watermarking - fonctionne mieux sur HTTPS)

## 📊 Interface

La page affiche:
1. **Menu de test** - 4 boutons pour choisir le type de test
2. **Composant de capture** - S'ouvre en plein écran selon le choix
3. **Résumé des captures** - Affiche toutes les captures effectuées
4. **Instructions** - Guide d'utilisation
5. **Configuration** - Infos sur permissions et setup

## 🔄 Flow de Test Recommandé

1. **Commencer par Photos** (plus simple)
   - Tester capture directe avec labels
   - Tester upload galerie
   - Tester delete et X sortie

2. **Ensuite Vidéo**
   - Enregistrer 30 secondes
   - Vérifier overlay GPS
   - Tester upload fichier
   - Vérifier auto-stop à 90s

3. **Puis Audio**
   - Enregistrer 30 secondes
   - Observer timer real-time
   - Tester upload fichier
   - Vérifier auto-stop à 180s

4. **Finalement MediaManager**
   - Ajouter plusieurs items (photos, vidéos, audio)
   - Tester viewer plein écran
   - Edit/replace/delete
   - Vérifier limite 10 items

## 📝 Documentation Complète

- **Plan de test**: `docs/TEST_MEDIA_CAPTURE.md`
- **Feuille de résultats**: `TEST_RESULTS.md` (racine du projet)

## 🐛 Signaler des Bugs

Si vous trouvez des bugs pendant les tests:

1. Noter l'étape précise
2. Comportement attendu vs réel
3. Vérifier console (F12)
4. Ajouter dans TEST_RESULTS.md

## 💡 Tips

- **Desktop testing**: Permissions limitées sur localhost HTTP
- **Mobile testing**: HTTPS requis (utiliser ngrok) pour GPS complet
- **Debug**: Console browser (F12) pour voir erreurs
- **Permissions**: Autoriser pour toute la session de test
- **Storage**: Les captures sont en mémoire, pas sauvegardées en DB

## 🚀 Prochaines Étapes

Si tous les tests passent:
1. ✅ Intégrer MediaManager dans modals réels (Arrival, Diagnostic, Repair, Finalization)
2. ✅ Tester flow complet intervention avec captures
3. ✅ Testing mobile end-to-end avec ngrok
4. ✅ Validation watermarking GPS en situation réelle
