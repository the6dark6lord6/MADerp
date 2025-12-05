# Debug: Phantom Incident Persistant

**Situation**: Cache vidé, DB vide (0 incidents actifs), mais intervention persiste dans Tech UI

---

## 🔍 Diagnostic Étape par Étape

### Étape 1: Ouvre DevTools Console

**Appuie sur `F12`** → Va dans **Console**

### Étape 2: Vérifier LocalStorage (Après Clear)

```javascript
// Vérifier si vraiment vide
console.log('LocalStorage keys:', Object.keys(localStorage));
console.log('LocalStorage length:', localStorage.length);

// Si pas vide, lister tout
if (localStorage.length > 0) {
  Object.keys(localStorage).forEach(key => {
    console.log(`  ${key}:`, localStorage.getItem(key));
  });
}
```

**Résultat Attendu**: `localStorage.length: 0`  
**Si != 0**: Le clear n'a pas fonctionné complètement

---

### Étape 3: Vérifier SessionStorage

```javascript
// Vérifier sessionStorage
console.log('SessionStorage keys:', Object.keys(sessionStorage));
console.log('SessionStorage length:', sessionStorage.length);

if (sessionStorage.length > 0) {
  Object.keys(sessionStorage).forEach(key => {
    console.log(`  ${key}:`, sessionStorage.getItem(key));
  });
}
```

---

### Étape 4: Vérifier IndexedDB

```javascript
// Vérifier IndexedDB (offline queue)
indexedDB.databases().then(dbs => {
  console.log('IndexedDB databases:', dbs);
  
  dbs.forEach(db => {
    console.log(`  Database: ${db.name} (version ${db.version})`);
  });
});
```

**État peut être dans**: `mad_crm_offline` database

---

### Étape 5: Intercepter l'API Response

Dans DevTools → **Network tab**:

1. **Reload la page** (F5)
2. **Chercher**: `interventions?status=active`
3. **Cliquer** sur la requête
4. **Voir Response**:

**Si Response contient des incidents**:
```json
{
  "interventions": [
    {
      "incident": {
        "id": "abc123",
        "status": "in_progress",
        "deletedAt": null  ← PROBLÈME ICI
      }
    }
  ]
}
```

**Si Response vide**:
```json
{
  "interventions": []
}
```

---

## 🎯 Scénarios Possibles

### Scénario A: API Retourne Incident (DB Issue)

**Symptôme**: Network tab montre incident dans response  
**Cause**: Incident pas soft-deleted dans DB  
**Solution**: Script de fix ci-dessous

### Scénario B: API Vide mais UI Montre (State Machine)

**Symptôme**: API retourne [], mais modal s'ouvre  
**Cause**: React state ou context avec incident cached  
**Solution**: Hard refresh + clear React Query cache

### Scénario C: IndexedDB Contient État

**Symptôme**: localStorage vide, API vide, mais incident visible  
**Cause**: État dans IndexedDB offline queue  
**Solution**: Clear IndexedDB

### Scénario D: Service Worker Cache

**Symptôme**: Tout vide mais persiste  
**Cause**: Service Worker a cached l'ancien état  
**Solution**: Unregister service workers

---

## 🔧 Solutions par Scénario

### Solution A: Force Soft-Delete l'Incident Fantôme

Si l'API retourne un incident, note son ID puis:

```javascript
// Dans console, remplace INCIDENT_ID
const incidentId = 'PASTE_ID_HERE';

fetch(`/api/super-admin/cleanup`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'delete-incident',
    incidentId: incidentId
  })
})
.then(r => r.json())
.then(data => {
  console.log('Résultat:', data);
  localStorage.clear();
  sessionStorage.clear();
  location.reload();
});
```

### Solution B: Nuclear Clear (Tout Vider)

```javascript
// Clear TOUT
localStorage.clear();
sessionStorage.clear();

// Clear IndexedDB
indexedDB.databases().then(dbs => {
  dbs.forEach(db => {
    indexedDB.deleteDatabase(db.name);
    console.log(`Deleted DB: ${db.name}`);
  });
});

// Unregister Service Workers
navigator.serviceWorker.getRegistrations().then(registrations => {
  registrations.forEach(registration => {
    registration.unregister();
    console.log('Unregistered SW');
  });
});

// Wait puis reload
setTimeout(() => {
  location.reload();
}, 1000);
```

### Solution C: Hard Reload avec Cache Disabled

1. **DevTools** ouvert (F12)
2. **Network tab**
3. **Cocher** ☑️ "Disable cache"
4. **Clic droit** sur refresh → "Empty Cache and Hard Reload"

---

## 🧪 Script de Test API

Exécute dans Console pour voir exactement ce que l'API retourne:

```javascript
async function testAPI() {
  console.log('🧪 Testing Tech Interventions API...\n');
  
  try {
    const response = await fetch('/api/tech/interventions?status=active');
    const data = await response.json();
    
    console.log('📊 Response Status:', response.status);
    console.log('📦 Response Data:', data);
    
    if (data.interventions) {
      console.log(`\n📋 Interventions Count: ${data.interventions.length}`);
      
      if (data.interventions.length > 0) {
        console.log('\n❌ PROBLEM: API returns incidents!');
        data.interventions.forEach((item, i) => {
          const inc = item.incident;
          console.log(`\n  ${i + 1}. Incident ID: ${inc.id}`);
          console.log(`     Company: ${inc.clientCompany}`);
          console.log(`     Status: ${inc.status}`);
          console.log(`     Deleted At: ${inc.deletedAt || 'NULL (ACTIVE!)'}`);
        });
      } else {
        console.log('✅ API returns empty array');
      }
    }
  } catch (error) {
    console.error('❌ API Error:', error);
  }
}

testAPI();
```

---

## 📋 Checklist Debug

Exécute dans cet ordre:

1. [ ] Vérifier localStorage vide
2. [ ] Vérifier sessionStorage vide  
3. [ ] Vérifier IndexedDB
4. [ ] Tester API avec script
5. [ ] Vérifier Network tab (API response)
6. [ ] Si API retourne incident → Solution A
7. [ ] Si API vide mais UI show → Solution B
8. [ ] Si persiste → Solution C (nuclear)

---

## 🚨 Si Rien Ne Marche

### Option Nucléaire: Reset Complet Browser

1. **Fermer** tous les onglets mad_crm
2. **Chrome**: `chrome://settings/clearBrowserData`
3. **Cocher**:
   - Cached images and files
   - Cookies and site data
   - Hosted app data
4. **Time range**: "All time"
5. **Clear data**
6. **Redémarrer** browser
7. **Rouvrir**: http://localhost:3000

---

## 📝 Rapport Résultats

Après avoir testé, rapporte:

```
1. localStorage.length: ___
2. sessionStorage.length: ___
3. IndexedDB databases: ___
4. API response (interventions.length): ___
5. Network tab shows incident: YES/NO
6. Modal opens automatically: YES/NO
```

---

**Commence par Étape 1-5, puis rapporte résultats.**
