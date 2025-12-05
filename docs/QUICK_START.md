# Quick Start - Tester Flow Tech

Guide rapide pour tester le flow tech complet en 5 minutes.

---

## 🚀 Setup Rapide

### 1. Démarrer le Serveur

```bash
npm run dev
```

Serveur démarre sur: **http://localhost:3001**

---

### 2. Créer un Utilisateur Tech

**Option A: Via UI** (RECOMMANDÉ):

1. Aller à: http://localhost:3001/signup
2. Créer compte:
   - **Email**: jean.tremblay@madservices.pro
   - **Password**: password123
   - **Nom**: Jean Tremblay
3. Login automatique

**Option B: Via Script**:

```bash
# Note: Peut avoir erreur si schema pas sync
# Utiliser Option A si problème
npx tsx scripts/create-test-tech.ts
```

---

### 3. Créer Incident de Test

**Dans un autre terminal**:

```bash
npx tsx scripts/create-test-incident.ts
```

**Résultat**:
- ✅ Incident créé et assigné à vous
- ✅ Geofence créé (Matagami)
- ✅ Type d'intervention configuré

**Note**: Vous verrez l'URL directe affichée dans la console.

---

### 4. Tester le Flow

#### A. Liste Interventions

Aller à: **http://localhost:3001/tech**

Vous devriez voir:
- Carte intervention "Transport ABC Inc."
- État: "🚗 En route"
- Progression visible

#### B. Ouvrir Intervention

Cliquer sur la carte → Redirige vers `/intervention/[id]`

Vous devriez voir:
- État actuel
- GPS tracking (si autorisé)
- Timer pool (quand actif)
- Boutons actions contextuels

#### C. Tester Transitions

**Simuler arrivée**:
- Pour l'instant, GPS tracking auto pas encore fully intégré
- Utiliser le bouton "Commencer pool" quand disponible

**Switcher modes**:
- Bouton "Changer mode" visible en POOL_ACTIVE
- Switch entre DIAGNOSTIC et REPAIR

**Voir itérations**:
- Historique s'affiche en bas
- Stats success/failed/in-progress

---

## 🧪 Tests Disponibles

### Test Services (Sans Serveur)

```bash
npx tsx scripts/test-phase2-flow.ts
```

**Teste**:
- GPS consolidation
- Geofencing
- State machine
- Pool timer
- Itérations

### Test API (Avec Serveur)

**Terminal 1**:
```bash
npm run dev
```

**Terminal 2**:
```bash
npx tsx scripts/test-api-endpoints.ts
```

**Teste**:
- POST /api/gps/track
- POST /api/intervention/[id]/transition
- POST /api/intervention/[id]/iteration
- GET endpoints

---

## 📱 Test Sur Mobile Réel

### Setup

1. Trouver votre IP local:
   ```bash
   # Windows PowerShell
   ipconfig | Select-String "IPv4"
   ```

2. Accéder depuis mobile:
   ```
   http://[VOTRE_IP]:3001/tech
   ```

3. Autoriser GPS quand demandé

4. Tester le flow complet!

---

## 🔧 Troubleshooting

### "Aucune intervention active"

→ Créer incident test:
```bash
npx tsx scripts/create-test-incident.ts
```

### "Aucun utilisateur trouvé"

→ Créer via signup:
- http://localhost:3001/signup
- jean.tremblay@madservices.pro / password123

### "GPS ne fonctionne pas"

→ Vérifier:
- HTTPS ou localhost (requis pour geolocation)
- Permissions navigateur
- Position détectée dans console

### "Serveur ne démarre pas"

→ Vérifier:
- Port 3001 libre
- `.env.local` configuré
- `npm install` exécuté

---

## 📊 Flow Complet Attendu

```
1. Login → /tech
   ✅ Voir liste interventions

2. Click intervention → /intervention/[id]
   ✅ Voir état actuel
   ✅ GPS tracking démarre auto
   ✅ Voir timer (si pool actif)

3. Selon l'état:
   
   ARRIVED:
   ✅ Bouton "Commencer pool"
   
   POOL_ACTIVE:
   ✅ Timer visible
   ✅ Bouton "Changer mode"
   ✅ Bouton "Solution trouvée"
   ✅ Historique itérations
   
   FINALIZING:
   ✅ Bouton "Compléter"

4. Terminer → COMPLETED
   ✅ Message succès
   ✅ Retour à /tech
```

---

## 🎯 Next Steps Après Test

Basé sur vos tests, vous découvrirez:
- Quels boutons manquent
- Quelle UX est friction
- Quels prompts sont nécessaires
- Quoi améliorer en priorité

**Puis on itère!**

---

**Prêt à tester en ~5 minutes!**

1. `npm run dev`
2. Signup: jean.tremblay@madservices.pro
3. `npx tsx scripts/create-test-incident.ts`
4. Aller à http://localhost:3001/tech
5. Click intervention
6. Tester le flow!
