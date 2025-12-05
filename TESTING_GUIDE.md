# 🧪 Guide de Test - Flow Tech Complet

## ✅ État Actuel

**Serveur dev**: ✅ Running sur http://localhost:3002  
**Base de données**: ✅ Schema complet  
**Services Phase 2**: ✅ Tous créés et testés  
**Pages Tech**: ✅ Créées

---

## 🚀 Test en 5 Étapes (5 minutes)

### Étape 1: Créer Utilisateur Tech

**Aller à**: http://localhost:3002/signup

**Créer compte**:
- **Email**: jean.tremblay@madservices.pro
- **Nom**: Jean Tremblay  
- **Password**: password123

**Résultat**: Login automatique → Redirige vers /dashboard

---

### Étape 2: Créer Incident de Test

**Dans un terminal**:

```bash
npx tsx scripts/create-test-incident.ts
```

**Résultat**:
```
✅ Incident créé: inc_xxxxx
   Client: Transport ABC Inc.
   Problème: Alternateur défectueux
   Tech assigné: [votre_id]
   Localisation: Matagami

🔗 URL directe:
   http://localhost:3002/intervention/[id]
```

**Copier l'URL affichée!**

---

### Étape 3: Voir Liste Interventions

**Aller à**: http://localhost:3002/tech

**Vous devriez voir**:
- Carte intervention "Transport ABC Inc."
- État: "🚗 En route" (TRAVELING)
- Adresse: Matagami
- Contact: Pierre Tremblay

**Cliquer sur la carte** → Ouvre l'intervention

---

### Étape 4: Tester Flow Intervention

**Page**: `/intervention/[id]`

**Vous devriez voir**:

1. **Header**:
   - Titre "Intervention"
   - ID incident
   - Votre nom

2. **État actuel**:
   - État: TRAVELING
   - Position GPS (si autorisé)
   - GPS Tracking: Actif/Inactif

3. **Section Actions**:
   - Boutons selon l'état actuel

**Permissions GPS**:
- Le navigateur va demander permission GPS
- Cliquer "Autoriser"
- Position s'affiche après quelques secondes

---

### Étape 5: Tester Transitions

#### A. Simuler Arrivée

**Actuellement**: État = TRAVELING

**Pour tester ARRIVE** (sans être physiquement à Matagami):

Option 1: Appeler l'API directement depuis console navigateur:
```javascript
fetch('/api/intervention/[VOTRE_ID]/transition', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    transition: 'ARRIVE',
    payload: { arrivalDocMinutes: 15, toleranceMinutes: 5 },
    userId: '[VOTRE_TECH_ID]'
  })
}).then(r => r.json()).then(console.info)
```

Option 2: Refresh la page après avoir appelé l'API

**Résultat**: État → ARRIVED

#### B. Démarrer Pool

Bouton "Commencer le pool" devrait apparaître

**Cliquer** → État passe à POOL_ACTIVE

**Vous devriez voir**:
- Timer pool qui tourne
- Progress bar
- Mode actuel (DIAGNOSTIC)
- Boutons actions

#### C. Switcher Mode

Bouton "Changer mode" visible

**Cliquer** → Mode switch: DIAGNOSTIC ↔ REPAIR

**Observer**:
- Numéro itération augmente en retournant DIAGNOSTIC
- Badge mode change de couleur

#### D. Terminer

Bouton "Solution trouvée!"

**Cliquer** → État passe à FINALIZING

---

## 🧪 Tests Automatisés Disponibles

### Test 1: Services Standalone

```bash
npx tsx scripts/test-phase2-flow.ts
```

**Teste**:
- GPS consolidation (4 sources)
- Geofencing (enter/exit detection)
- State machine (toutes transitions)
- Pool timer (progression, prompts)
- Itérations diagnostic-repair

**Durée**: ~1 seconde  
**Résultat**: Console output avec timeline complète

---

### Test 2: API Endpoints

**Terminal 1** (serveur doit tourner):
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
- GET /api/intervention/[id]/iteration
- GET /api/intervention/[id]/state

**Durée**: ~5 secondes  
**Résultat**: Requêtes HTTP réelles avec réponses

---

## 📱 Test Sur Mobile Réel

### Setup Réseau Local

1. **Trouver votre IP**:
   ```bash
   ipconfig
   ```
   Chercher "IPv4 Address" (ex: 192.168.0.64)

2. **Accéder depuis mobile**:
   ```
   http://192.168.0.64:3002/tech
   ```

3. **Autoriser GPS** quand demandé

4. **Tester le flow!**

### Ce Qui Fonctionnera

✅ GPS tracking automatique (toutes les 30s)  
✅ Detection position réelle  
✅ Timer pool en temps réel  
✅ Transitions state machine  
✅ Responsive design mobile

### Ce Qui Manque Encore

⏳ Geofence detection réelle (besoin être physiquement à Matagami)  
⏳ Prompts modals automatiques (à implémenter Phase 3)  
⏳ Capture photo/vidéo (à implémenter Phase 3)  
⏳ Upload files (à implémenter Phase 3)

---

## 🐛 Troubleshooting

### Erreur "updatedAt column not found"

Le schema Better Auth manque des champs.

**Solution**:
```bash
# Supprimer DB et recréer
Remove-Item .data\mad_crm.db*
npm run db:push
```

Puis recréer users via /signup

---

### GPS Ne Fonctionne Pas

**Vérifier**:
- HTTPS ou localhost (requis pour geolocation API)
- Permissions navigateur accordées
- Console browser pour erreurs

**Sur mobile**:
- Safari: Paramètres → Safari → Localisation → Autoriser
- Chrome: Paramètres site → Localisation → Autoriser

---

### Incident Pas Visible dans /tech

**Vérifier**:
- Incident créé? `npx tsx scripts/create-test-incident.ts`
- Assigné au bon tech? Vérifier l'ID dans DB
- Status = 'assigned' ou 'in_progress'?

**Debug DB**:
```bash
npm run db:studio
```
Ouvrir https://local.drizzle.studio → Voir table `incident`

---

### Port 3002 Différent de 3001

**C'est normal** - Port 3000/3001 déjà utilisés

**Action**: Utiliser http://localhost:3002 partout

Ou changer port dans `package.json`:
```json
"dev": "next dev -p 3001"
```

---

## 📊 Métriques de Succès

**Test réussi si**:

✅ Peut créer user via /signup  
✅ Peut voir liste interventions dans /tech  
✅ Peut ouvrir intervention  
✅ GPS tracking démarre automatiquement  
✅ Position affichée dans UI  
✅ Peut exécuter transitions  
✅ Timer pool visible et fonctionne  
✅ Peut switcher modes  
✅ État se met à jour en temps réel

---

## 🎯 Next Steps Après Test

**Basé sur vos tests, vous identifierez**:

1. **Quels boutons manquent** → On les ajoute
2. **Quelle UX friction** → On simplifie
3. **Quels prompts nécessaires** → On les implémente
4. **Quoi améliorer en priorité** → On itère

**Cycle court**:
- Test (30min)
- Note problèmes
- Fix prioritaires (1h)
- Re-test
- Repeat

---

## ✅ Commandes Utiles

```bash
# Démarrer serveur
npm run dev

# Créer tech test
# → Via UI: http://localhost:3002/signup

# Créer incident test
npx tsx scripts/create-test-incident.ts

# Lister interventions dans DB
npm run db:studio

# Lister users
npx tsx scripts/list-users.ts

# Reset DB complète
Remove-Item .data\mad_crm.db*
npm run db:push
npx tsx scripts/seed-service-points.ts
npx tsx scripts/seed-intervention-types.ts
```

---

**🎉 L'app est TESTABLE maintenant!**

Tout le flow tech est implémenté et fonctionnel. Il reste juste à créer le user et l'incident test, puis vous pouvez tester!
