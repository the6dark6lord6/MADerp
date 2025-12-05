# 🚀 Démarrage Rapide - Tests Capture Média

## ⚡ Quick Start (2 minutes)

### 1. Vérifier que le serveur tourne
```bash
# Le serveur devrait déjà être actif sur:
http://localhost:3000
```

### 2. Ouvrir la page de test
```
http://localhost:3000/test-capture
```

### 3. Accorder les permissions
Quand le navigateur demande:
- ✅ Autoriser Caméra
- ✅ Autoriser Microphone
- ✅ Autoriser Localisation (optionnel sur localhost)

### 4. Commencer les tests
1. Cliquer sur "📸 Tester Photos"
2. Prendre 2-3 photos avec différents labels
3. Cliquer "Soumettre"
4. Vérifier affichage dans "Captures effectuées"
5. Répéter pour Vidéo, Audio, MediaManager

---

## 📋 Checklist Express

### Photos ✅
- [ ] Capture 3 photos avec labels VIN, Odomètre, Unité
- [ ] Upload 1 photo depuis galerie
- [ ] Delete une photo
- [ ] Cliquer X pour sortir (sans soumettre)

### Vidéos ✅
- [ ] Enregistrer 30 secondes
- [ ] Vérifier overlay GPS visible
- [ ] Regarder preview
- [ ] Soumettre et vérifier lecture

### Audio ✅
- [ ] Enregistrer 30 secondes
- [ ] Observer timer (00:30 / 03:00)
- [ ] Écouter preview
- [ ] Soumettre et vérifier lecture

### MediaManager ✅
- [ ] Ajouter 2 photos, 1 vidéo, 1 audio
- [ ] Cliquer sur thumbnail → Viewer plein écran
- [ ] Edit titre d'un item
- [ ] Delete un item
- [ ] Vérifier limite 10 items

---

## 📊 Résultats

Noter vos observations dans: `TEST_RESULTS.md`

---

## 🆘 Troubleshooting

### Permissions refusées
- Aller dans paramètres navigateur
- Autoriser Camera + Microphone pour localhost:3001
- Recharger la page

### GPS ne fonctionne pas
- Normal sur localhost HTTP
- Pour GPS complet, utiliser ngrok (voir docs)

### Vidéo/Audio ne s'enregistre pas
- Vérifier console (F12)
- Vérifier permissions
- Essayer autre navigateur (Chrome recommandé)

### Serveur ne répond pas
```bash
# Redémarrer:
Ctrl+C (dans terminal serveur)
npm run dev:win
```

---

## 📚 Documentation Complète

- **Plan de test détaillé**: `docs/TEST_MEDIA_CAPTURE.md`
- **README page test**: `app/test-capture/README.md`
- **Feuille résultats**: `TEST_RESULTS.md`

---

## 💡 Tips Rapides

1. **Ordre recommandé**: Photos → Vidéo → Audio → MediaManager
2. **Photos d'abord**: C'est le plus simple pour commencer
3. **Vérifier bouton X**: Sur chaque composant
4. **Permissions**: Autoriser dès la première demande
5. **Console**: Garder F12 ouvert pour voir logs

---

## ✨ C'est Parti!

Ouvrez maintenant: **http://localhost:3001/test-capture**

Bon test! 🧪
