# 🧪 Tests Capture Média - Guide Complet

> **Status**: 🟢 Ready for Testing  
> **URL**: http://localhost:3001/test-capture  
> **Date**: 2025-11-12

---

## 🚀 Démarrage Ultra-Rapide (2 minutes)

### Étape 1: Lire le Quick Start
```bash
# Ouvrir ce fichier:
START_TESTS.md
```

### Étape 2: Ouvrir la page de test
http://localhost:3000/test-capture

### Étape 3: Commencer les tests
1. Cliquer sur "📸 Tester Photos"
2. Autoriser permissions Camera
3. Prendre 2-3 photos
4. Observer les captures dans la section résultats

**C'est parti!** 🎉

---

## 📚 Table des Matières

### Pour Démarrer
- **[START_TESTS.md](START_TESTS.md)** - Quick Start en 4 étapes
- **[SETUP_COMPLETE.md](SETUP_COMPLETE.md)** - Ce qui a été configuré

### Pour Tester
- **[TEST_RESULTS.md](TEST_RESULTS.md)** - 📊 Feuille de résultats (à remplir)
- **[docs/TEST_MEDIA_CAPTURE.md](docs/TEST_MEDIA_CAPTURE.md)** - Plan de test complet (28 test cases)

### Pour Comprendre
- **[TESTS_OVERVIEW.md](TESTS_OVERVIEW.md)** - Vue d'ensemble et navigation
- **[app/test-capture/README.md](app/test-capture/README.md)** - Documentation page de test

---

## 🎯 Que Tester?

### 📸 Photos (6 tests)
- Capture multiple avec labels (VIN, Odomètre, etc.)
- Upload depuis galerie
- Watermark GPS + timestamp
- Delete individuelle
- Bouton X sortie

### 📹 Vidéos (7 tests)
- Enregistrement 30-90 secondes
- Overlay GPS en temps réel
- Upload fichier
- Auto-stop max duration
- Preview et contrôles

### 🎤 Audio (8 tests)
- Enregistrement 5-180 secondes
- Timer + progress bar
- Upload fichier
- Auto-stop max duration
- Preview et contrôles

### 📂 MediaManager (7 tests)
- Grid responsive
- Viewer plein écran
- Edit titre/commentaire
- Replace et delete médias
- Limite 10 items

**Total: 28 test cases**

---

## 📖 Guide de Navigation

```
Je veux...                          → Lire ce fichier
─────────────────────────────────────────────────────
Commencer rapidement (5 min)       → START_TESTS.md
Plan de test complet               → docs/TEST_MEDIA_CAPTURE.md
Noter mes résultats                → TEST_RESULTS.md
Comprendre ce qui a été fait       → SETUP_COMPLETE.md
Vue d'ensemble navigation          → TESTS_OVERVIEW.md
Infos page de test                 → app/test-capture/README.md
```

---

## ⚙️ Configuration Actuelle

```yaml
Serveur: http://localhost:3001
Port: 3001
Mode: Development
HTTPS: Non (localhost)
Permissions: Camera + Microphone (GPS limité)
```

### Pour GPS Complet (Mobile)
Voir: `docs/TEST_MEDIA_CAPTURE.md` - Section "Tests Mobile avec ngrok"

---

## 🎨 Composants Testés

```
components/media/
├── PhotoCapture.tsx     → Capture photos + labels
├── VideoRecorder.tsx    → Enregistrement vidéo
├── AudioRecorder.tsx    → Enregistrement audio
├── MediaManager.tsx     → Gestionnaire médias
├── MediaViewer.tsx      → Viewer plein écran
└── MediaItem.tsx        → Card média individuelle
```

---

## ✅ Checklist Avant de Commencer

- [x] Serveur running sur port 3001
- [x] Page de test accessible
- [x] Documentation créée (6 fichiers)
- [ ] Navigateur ouvert sur http://localhost:3001/test-capture
- [ ] Permissions accordées (Camera + Mic)
- [ ] Console ouverte (F12) pour debug
- [ ] TEST_RESULTS.md ouvert pour noter

---

## 🎯 Objectif

Valider que le système de capture média (Photos, Vidéos, Audio) + MediaManager est **production-ready** avant intégration dans le flow réel d'intervention MAD Services.

### Critères de succès
- ✅ 28 test cases passent
- ✅ Aucun bug critique
- ✅ UX fluide
- ✅ Permissions fonctionnent
- ✅ Watermarking visible
- ✅ Upload fichiers OK
- ✅ Gestion médias complète

---

## 📊 Structure Tests

```
28 Test Cases
├── Photos (6)
│   ├── Capture directe
│   ├── Upload galerie
│   ├── Labels cliquables
│   ├── Watermark GPS
│   ├── Delete individuelle
│   └── Bouton X sortie
│
├── Vidéos (7)
│   ├── Enregistrement 30s
│   ├── Overlay GPS
│   ├── Preview
│   ├── Upload fichier
│   ├── Validation durée
│   ├── Auto-stop 90s
│   └── Bouton X sortie
│
├── Audio (8)
│   ├── Enregistrement 30s
│   ├── Timer real-time
│   ├── Progress bar
│   ├── Preview
│   ├── Upload fichier
│   ├── Validation durée
│   ├── Auto-stop 180s
│   └── Bouton X sortie
│
└── MediaManager (7)
    ├── Grid display
    ├── Viewer plein écran
    ├── Navigation prev/next
    ├── Edit titre/commentaire
    ├── Replace média
    ├── Delete confirmation
    └── Limite maxItems
```

---

## 🐛 Support

### Problème Permissions
```
Paramètres navigateur → localhost:3001
Autoriser Camera + Microphone
Recharger page
```

### Serveur ne répond pas
```bash
Ctrl+C
npm run dev:win
```

### GPS ne fonctionne pas
```
Normal sur localhost HTTP
Pour GPS complet: utiliser ngrok
Voir docs/TEST_MEDIA_CAPTURE.md
```

---

## 🚀 Action Suivante

### 👉 Étape 1
Ouvrir: **START_TESTS.md**

### 👉 Étape 2
Navigateur: **http://localhost:3001/test-capture**

### 👉 Étape 3
Commencer par **Photos** (le plus simple)

---

## 📞 Ressources

| Ressource | Lien |
|-----------|------|
| Page de test | http://localhost:3001/test-capture |
| Quick start | [START_TESTS.md](START_TESTS.md) |
| Plan complet | [docs/TEST_MEDIA_CAPTURE.md](docs/TEST_MEDIA_CAPTURE.md) |
| Résultats | [TEST_RESULTS.md](TEST_RESULTS.md) |
| Overview | [TESTS_OVERVIEW.md](TESTS_OVERVIEW.md) |
| Setup | [SETUP_COMPLETE.md](SETUP_COMPLETE.md) |

---

**Let's test!** 🧪✨

Ouvrir maintenant: http://localhost:3001/test-capture
