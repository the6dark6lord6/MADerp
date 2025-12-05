# ⚡ TESTER MAINTENANT - 2 Minutes

## ✅ Serveur Running: http://localhost:3002

---

## 🏃 3 Étapes Exactes

### 1️⃣ Créer User (30s)

**http://localhost:3002/signup**

```
Email: jean@madservices.pro
Name: Jean Test
Password: password123
```

Click **Sign Up**

---

### 2️⃣ Voir Interventions (10s)

**http://localhost:3002/tech**

Vous devriez voir:
- Carte "Transport ABC Inc."
- État: 🚗 En route
- Adresse: Matagami

**Click sur la carte**

---

### 3️⃣ Tester Flow (1min)

**Page ouverte**: `/intervention/[id]`

**Vous verrez**:
- État actuel (TRAVELING)
- GPS tracking (vert = actif)
- Position (si GPS autorisé)
- Boutons actions

**Tester**:
1. Autoriser GPS si demandé
2. Voir position s'afficher
3. Observer timer (quand pool actif)
4. Cliquer boutons actions

---

## 🎮 Actions Disponibles

**Selon l'état, boutons différents apparaissent**:

- **ARRIVED** → "Commencer pool"
- **POOL_ACTIVE** → "Changer mode", "Solution trouvée"
- **FINALIZING** → "Compléter"

---

## 🧪 Simuler Transitions (Console Browser)

**F12** pour ouvrir console, puis:

### Arriver sur site:
```js
fetch('/api/intervention/NBWT-KylfjowDgwjuz8mA/transition', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    transition: 'ARRIVE',
    payload: {arrivalDocMinutes: 15, toleranceMinutes: 5},
    userId: 'VOTRE_USER_ID'
  })
}).then(r => r.json()).then(d => {console.info(d); location.reload()})
```

*Remplacer `VOTRE_USER_ID` avec l'ID de votre user (visible dans dashboard)*

---

## ✅ C'est Tout!

**L'app fonctionne**. Tout le backend Phase 2 est là.

**Manque juste**: 
- Prompts modals automatiques
- Capture photo/vidéo
- UI polish

Mais le **core flow est testable**!

---

**GO TESTER**: http://localhost:3002/tech
