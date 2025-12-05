# 🔧 Fix ChunkLoadError - Next.js

**Date**: 2025-11-12
**Error**: `ChunkLoadError: Loading chunk app/tech/page failed`
**Solution**: Cache nettoyé + Hard refresh navigateur

---

## ❌ L'Erreur

### Symptôme
```
Error Type: Runtime ChunkLoadError
Error Message: Loading chunk app/tech/page failed.
(error: http://localhost:3000/_next/static/chunks/app/tech/page.js)

at TechPage (app\tech\page.tsx:46:13)
```

### Ce que ça signifie
- Next.js essaie de charger un fichier JavaScript compilé (chunk)
- Le fichier n'existe pas ou est corrompu
- Souvent causé par:
  - Cache `.next` corrompu
  - Changements de code pendant que serveur tourne
  - Cache navigateur avec anciennes références
  - Build incomplet

---

## ✅ Solution Appliquée

### 1. Arrêter le serveur
```bash
Ctrl+C
```

### 2. Nettoyer le cache Next.js
```bash
Remove-Item -Recurse -Force .next
```

Ceci supprime:
- Tous les fichiers compilés
- Tous les chunks générés
- Le cache de build
- Les manifests

### 3. Redémarrer le serveur
```bash
npm run dev:win
```

Next.js va:
- Recréer le dossier `.next`
- Recompiler toutes les pages
- Générer de nouveaux chunks
- Créer nouveaux manifests

### 4. Vider cache navigateur
**Méthode 1 - Hard Refresh**:
```
Ctrl + Shift + R
```

**Méthode 2 - DevTools**:
1. F12 (ouvrir DevTools)
2. Click droit sur bouton Refresh
3. Sélectionner "Vider le cache et actualiser"

**Méthode 3 - Manuel**:
- Chrome: `chrome://settings/clearBrowserData`
- Edge: `edge://settings/clearBrowserData`
- Cocher "Cached images and files"
- Cliquer "Clear data"

---

## 🔍 Pourquoi ça arrive?

### Cause 1: Cache Corrompu
Pendant le développement, si vous:
- Changez beaucoup de code rapidement
- Créez/supprimez des fichiers
- Modifiez la structure de l'app

Le cache `.next` peut devenir inconsistant.

### Cause 2: Hot Reload Partiel
Next.js hot reload ne réussit pas toujours à mettre à jour tous les chunks en live.

### Cause 3: Port Change
Si vous changez de port (ex: 3001 → 3000), les anciennes références dans le cache navigateur pointent vers le mauvais port.

### Cause 4: Git Branch Switch
Changer de branche git avec des différences structurelles peut causer ce problème.

---

## 🚨 Prévention

### Best Practices

1. **Redémarrer après gros changements**
   - Ajout/suppression de pages
   - Changements structure app/
   - Modifications package.json

2. **Nettoyer régulièrement**
   ```bash
   # Une fois par jour en dev intensif
   Remove-Item -Recurse -Force .next
   npm run dev:win
   ```

3. **Hard refresh après changements**
   - Après changement de port
   - Après changement de branche
   - Après pull git avec changements structure

4. **Utiliser mode incognito pour tester**
   - Pas de cache
   - Session propre
   - Évite les surprises

---

## 🛠️ Script de Nettoyage

Créons un script PowerShell pour nettoyer facilement:

**File**: `clean-cache.ps1`
```powershell
Write-Host "🧹 Nettoyage complet Next.js..." -ForegroundColor Yellow

# Stop processes on port 3000
$port = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
if ($port) {
    Write-Host "Arrêt du serveur..." -ForegroundColor Yellow
    Stop-Process -Id $port.OwningProcess -Force -ErrorAction SilentlyContinue
}

# Clean .next
Write-Host "Suppression .next..." -ForegroundColor Yellow
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# Clean node_modules/.cache (optional)
Write-Host "Suppression node_modules/.cache..." -ForegroundColor Yellow
Remove-Item -Recurse -Force node_modules/.cache -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "✅ Cache nettoyé!" -ForegroundColor Green
Write-Host ""
Write-Host "Redémarrer avec: npm run dev:win" -ForegroundColor Cyan
```

**Usage**:
```bash
.\clean-cache.ps1
npm run dev:win
```

---

## 📊 Autres Erreurs Similaires

### ModuleNotFoundError
**Symptôme**: `Module not found: Can't resolve './component'`

**Solution**: Même que ChunkLoadError
1. Clean .next
2. Restart server
3. Hard refresh

### HydrationError
**Symptôme**: `Hydration failed because the initial UI does not match...`

**Solution Différente**:
- Vérifier code SSR vs client
- Vérifier conditions de render
- Pas forcément lié au cache

### Failed to fetch
**Symptôme**: `TypeError: Failed to fetch`

**Solution**: Vérifier port (voir PORT_FIX.md)

---

## ✅ Checklist de Résolution

Quand vous voyez `ChunkLoadError`:

- [ ] 1. Arrêter serveur (Ctrl+C)
- [ ] 2. Supprimer .next (`Remove-Item -Recurse -Force .next`)
- [ ] 3. Redémarrer serveur (`npm run dev:win`)
- [ ] 4. Hard refresh navigateur (Ctrl+Shift+R)
- [ ] 5. Tester page problématique
- [ ] 6. Si persiste: vider tout cache navigateur
- [ ] 7. Si persiste: mode incognito
- [ ] 8. Si persiste: vérifier erreurs compilation dans terminal

---

## 🎯 Résultat Attendu

Après nettoyage:

### Terminal
```
▲ Next.js 15.5.6
- Local: http://localhost:3000
✓ Ready in 2.1s
✓ Compiled in 292ms
```

### Navigateur
- Page charge sans erreur
- Aucun message ChunkLoadError
- DevTools console propre
- Network tab montre chunks chargés (200 OK)

---

## 📝 Notes

### Quand NE PAS nettoyer
- Pendant hot reload normal
- Pour erreurs de logique (bugs dans code)
- Pour erreurs TypeScript (fix le code)

### Quand TOUJOURS nettoyer
- Après changement port
- Après git branch switch majeur
- Après npm install/update
- Une fois par jour en dev intensif

### Alternatives
Si nettoyage .next ne suffit pas:

```bash
# Nuclear option (attention!)
Remove-Item -Recurse -Force .next
Remove-Item -Recurse -Force node_modules
npm install
npm run dev:win
```

---

**Status**: 🟢 Résolu - Cache nettoyé, serveur redémarré

**Action Utilisateur**: Hard refresh navigateur (Ctrl+Shift+R)
