# Guide: Clear Browser Cache - Incident Fantôme

**Problème**: Incident supprimé de la DB mais toujours visible dans l'UI Tech

**Cause**: Cache du navigateur (localStorage, sessionStorage, React Query cache)

---

## 🔧 Solution Rapide (1 minute)

### Méthode 1: Console Browser (Recommandé)

1. **Ouvrir DevTools**: `F12` ou `Ctrl+Shift+I`

2. **Aller dans Console**

3. **Coller et exécuter**:
```javascript
// Clear tout le localStorage
localStorage.clear();

// Clear sessionStorage aussi
sessionStorage.clear();

// Afficher confirmation
console.log('✅ Cache cleared!');

// Recharger page
location.reload();
```

4. **La page va recharger** et l'incident fantôme devrait disparaître

---

### Méthode 2: Hard Refresh

1. **Ouvrir DevTools**: `F12`

2. **Aller dans Network tab**

3. **Cocher** ☑️ "Disable cache"

4. **Clic droit sur refresh** → "Empty Cache and Hard Reload"

5. **Ou simplement**: `Ctrl + Shift + R`

---

### Méthode 3: Clear Site Data (Nuclear Option)

1. **DevTools** → **Application tab**

2. **Storage** (menu gauche)

3. **Clear storage** (section en haut)

4. **Cocher tout**:
   - Local storage
   - Session storage
   - IndexedDB
   - Cookies

5. **Clic "Clear site data"**

6. **Refresh**: `F5`

---

## 🔍 Diagnostic

### Vérifier si c'est un problème de cache

Dans Console DevTools:

```javascript
// Voir ce qu'il y a dans localStorage
console.log('LocalStorage keys:', Object.keys(localStorage));

// Chercher les clés intervention/incident
Object.keys(localStorage).forEach(key => {
  if (key.includes('intervention') || key.includes('incident') || key.includes('state')) {
    console.log(key, ':', localStorage.getItem(key));
  }
});
```

---

## 🧪 Vérifier API vs UI

### Test 1: L'API retourne bien 0 incidents

**DevTools** → **Network** → **Reload page**

Chercher requête: `GET /api/tech/interventions?status=active`

**Réponse devrait être**: `{ data: [] }` ou `{ interventions: [] }`

Si l'API retourne des incidents → **Problème serveur**  
Si l'API retourne `[]` mais UI montre incidents → **Problème cache**

---

### Test 2: Vérifier DB directement

Dans terminal projet:

```powershell
npm exec tsx scripts/check-incidents-in-db.ts
```

**Devrait afficher**:
```
Total incidents in DB: 11
Active incidents (deleted_at IS NULL): 0  ← Important!
Deleted incidents (deleted_at IS NOT NULL): 11
```

Si "Active incidents" = 0 mais UI montre incident → **Cache browser**

---

## 🎯 Pourquoi Ce Problème Arrive

### Cache Layers dans l'App

1. **Browser Cache** (HTML/CSS/JS files)
2. **HTTP Cache** (API responses)
3. **React Query Cache** (en mémoire)
4. **LocalStorage** (état intervention persisté)
5. **SessionStorage** (temporaire)
6. **IndexedDB** (offline media queue)

### Scénarios Communs

**Scénario A**: Delete All → Incident still shows
- **Cause**: localStorage contient état sauvegardé
- **Solution**: `localStorage.clear()`

**Scénario B**: API retourne [] mais UI montre data
- **Cause**: React Query stale cache
- **Solution**: Hard refresh ou disable cache

**Scénario C**: Modal s'ouvre automatiquement
- **Cause**: State machine dans localStorage
- **Solution**: Clear localStorage intervention-state

---

## 🛠️ Solutions Permanentes (Future)

### Option 1: Cache Versioning

```typescript
const CACHE_VERSION = '1.0.0';
const cachedVersion = localStorage.getItem('cache-version');

if (cachedVersion !== CACHE_VERSION) {
  // Clear old cache
  localStorage.clear();
  localStorage.setItem('cache-version', CACHE_VERSION);
}
```

### Option 2: TTL on Cache

```typescript
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCachedData(key: string) {
  const cached = localStorage.getItem(key);
  if (!cached) return null;
  
  const { data, timestamp } = JSON.parse(cached);
  
  if (Date.now() - timestamp > CACHE_TTL) {
    localStorage.removeItem(key);
    return null;
  }
  
  return data;
}
```

### Option 3: Clear Cache Button (Dev Mode)

Ajouter dans DevModeToggle:

```typescript
<button onClick={() => {
  localStorage.clear();
  sessionStorage.clear();
  window.location.reload();
}}>
  🧹 Clear All Cache
</button>
```

---

## 📋 Checklist Troubleshooting

Quand incident fantôme apparaît:

- [ ] Vérifier DB: `npm exec tsx scripts/check-incidents-in-db.ts`
  - [ ] Active incidents = 0? → Problème cache
  - [ ] Active incidents > 0? → Problème API filtering

- [ ] Vérifier API response (Network tab)
  - [ ] API retourne []? → Problème cache
  - [ ] API retourne incidents? → Problème backend filter

- [ ] Clear cache
  - [ ] `localStorage.clear()`
  - [ ] `sessionStorage.clear()`
  - [ ] Hard refresh `Ctrl+Shift+R`

- [ ] Vérifier après reload
  - [ ] Incident disparu? → ✅ Résolu
  - [ ] Incident persiste? → Investigate React Query

---

## 🔥 Emergency Clear Script

Bookmark ce script dans browser:

```javascript
javascript:(function(){localStorage.clear();sessionStorage.clear();location.reload();})();
```

**Usage**:
1. Créer nouveau bookmark
2. Coller script dans URL
3. Nom: "🧹 Clear MAD Cache"
4. Cliquer bookmark quand problème cache

---

## 📝 Pattern à Suivre

### Après chaque "Delete All"

1. **Clear localStorage**:
   ```javascript
   localStorage.clear();
   ```

2. **Ou clear sélectif**:
   ```javascript
   ['intervention-state', 'incident-list', 'current-intervention']
     .forEach(key => localStorage.removeItem(key));
   ```

3. **Reload page**:
   ```javascript
   location.reload();
   ```

---

## 🎓 Cache Strategy Best Practices

### DO
- ✅ Cache avec TTL (time-to-live)
- ✅ Version cache keys (`intervention-v2`)
- ✅ Clear cache on logout
- ✅ Validate cached data avant utilisation
- ✅ Handle cache miss gracefully

### DON'T
- ❌ Cache données sans expiration
- ❌ Trust cached data blindly
- ❌ Store sensitive data in localStorage
- ❌ Cache large datasets
- ❌ Ignore cache invalidation

---

**Status**: ✅ Guide complet  
**Next**: Implémenter cache clear button en dev mode
