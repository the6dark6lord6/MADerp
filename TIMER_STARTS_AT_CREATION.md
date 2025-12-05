# Timer Démarre à la Création de l'Incident

**Date**: 2025-11-12
**Principe**: Hot Potato lancée dès la création
**Status**: ✅ Implemented

---

## 🔥 Principe Hot Potato

**Le timer d'acceptation démarre dès que l'incident est CRÉÉ**, pas quand le tech l'ouvre.

### Pourquoi C'est Critique

**Scenario sans timer initial**:
```
1. Dispatcher crée incident à 10h00
2. Tech ouvre intervention à 10h30 → Timer démarre
3. Tech a 10 min pour accepter (jusqu'à 10h40)
4. Total: 40 minutes depuis création
```

**Scenario avec timer initial** (Hot Potato):
```
1. Dispatcher crée incident à 10h00 → Timer démarre ⏱️
2. Tech a jusqu'à 10h10 pour accepter
3. Si pas accepté à 10h10 → Alert dispatcher
4. Total: 10 minutes max depuis création ✅
```

**Résultat**: Zero temps mort. La patate chaude est lancée immédiatement!

---

## Implementation

### Incident Creation

**File**: `scripts/create-test-incident-with-timer.ts` (pour MVP)

**Logic**:
```typescript
// 1. Create initial context - Timer starts NOW
const initialContext = createInitialContext(incidentId);
// → state: PENDING_ACCEPTANCE
// → acceptanceStartTime: new Date()
// → acceptanceDeadline: new Date() + 10 min

// 2. Create incident with context already initialized
await db.insert(incident).values({
  id: incidentId,
  status: 'created',
  assignedTechId: techId,
  stateContext: JSON.stringify(initialContext), // ✅ Timer active dès création
  createdAt: new Date(),
  // ... other fields
});
```

**Result**: Incident créé → Timer actif immédiatement

### Future: Dispatcher UI

**File**: `app/api/incidents/route.ts` (à créer)

```typescript
export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    clientCompany,
    problemNature,
    location,
    assignedTechId,
    // ... other fields
  } = body;
  
  // Generate incident ID
  const incidentId = nanoid();
  
  // Initialize state machine - Timer starts NOW
  const initialContext = createInitialContext(incidentId);
  
  // Create incident
  await db.insert(incident).values({
    id: incidentId,
    status: 'created',
    assignedTechId,
    stateContext: JSON.stringify(initialContext), // Timer actif
    createdAt: new Date(),
    // ... other fields
  });
  
  // Notify tech (push notification, SMS, etc.)
  await notifyTech(assignedTechId, {
    message: 'Nouvelle intervention assignée - 10 min pour accepter',
    incidentId,
  });
  
  return NextResponse.json({ id: incidentId, state: 'PENDING_ACCEPTANCE' });
}
```

---

## Timeline Example

### Dispatcher Creates Incident

**10h00:00** - Incident créé
```
Status: created
State: PENDING_ACCEPTANCE
acceptanceStartTime: 10h00:00
acceptanceDeadline: 10h10:00
Timer: 0/10 min [0%]
```

**10h02:00** - Tech voit notification (2 min plus tard)
```
Timer: 2/10 min [20%] ← Déjà 2 minutes écoulées!
Message: "8 minutes pour accepter"
```

**10h05:00** - Modal 50% (si implémenté)
```
Timer: 5/10 min [50%]
Modal: "Avez-vous vu cette intervention?"
```

**10h09:00** - Modal 90%
```
Timer: 9/10 min [90%]
Modal: "Acceptation requise - 1 minute restante"
```

**10h10:00** - Modal 100%
```
Timer: 10/10 min [100%]
Modal: "Temps d'acceptation écoulé - Pourquoi?"
Options:
  [ ] Trop loin de ma position
  [ ] Pas disponible
  [ ] Autre: _______
→ Notify dispatcher: Tech n'a pas accepté
```

---

## Benefits

### 1. Zero Temps Mort
Pas de délai entre création et début du timer. La patate chaude est immédiatement active.

### 2. Accountability Immédiate
Tech sait qu'il a 10 minutes DÈS la création, pas 10 minutes dès qu'il ouvre.

### 3. Dispatcher Visibility
Dispatcher peut voir en temps réel:
- "Incident créé il y a 7 min - Pas encore accepté"
- "Tech a 3 min pour accepter avant escalade"

### 4. Performance Metrics
Statistiques précises:
- Temps moyen d'acceptation (réel)
- Taux d'acceptation dans les délais
- Techs qui réagissent vite vs lents

### 5. Client Service
Client reçoit service plus rapide car pas de temps mort entre création et acceptation.

---

## Dashboard Dispatcher (Future)

### "Patates Chaudes" View

```
┌─────────────────────────────────────────────────┐
│ 🔥 Interventions en Attente d'Acceptation      │
├─────────────────────────────────────────────────┤
│                                                 │
│ ⚠️ Incident #tt3x... - Jean Tremblay           │
│    Créé il y a: 8 min (limite: 10 min)         │
│    Timer: [████████████████░░] 80%             │
│    Status: Pas encore accepté                   │
│                                                 │
│ 🔥 Incident #abc1... - Marie Gagnon            │
│    Créé il y a: 12 min (limite: 10 min) ⚠️     │
│    Timer: [████████████████████] 120% - OVERDUE│
│    Status: Pas accepté - ESCALADE REQUISE       │
│    [Réassigner] [Annuler]                       │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## Testing

### Test New Incident

**URL**: http://localhost:3000/intervention/tt3xaiQwEeuAoTaeDuvDt

**What you should see**:
```
Breadcrumb: [●] Acceptation → [ ] Déplacement → ...
Timer: 0/10 min [X%] ← Should be ticking!
Modal: "Nouvelle Intervention" opens
```

**Timer started**: ✅ Dès la création (il y a ~30 secondes)

**Expected**: Timer devrait montrer 0 ou 1 minute déjà écoulée!

---

## Production Flow

### Dispatcher Creates Incident

```
1. Dispatcher form:
   - Client info
   - Problem description
   - Location
   - Select tech from available list
   
2. Click "Créer Intervention"

3. API creates incident:
   POST /api/incidents
   → stateContext initialized
   → Timer starts at creation ✅
   
4. Notify tech:
   - Push notification
   - SMS
   - App badge
   Message: "Nouvelle intervention - 10 min pour accepter"
   
5. Timer ticking for tech:
   - Even if tech hasn't opened app yet
   - Countdown visible in dispatcher dashboard
   - Escalation automatic at 100%
```

---

## ✅ Status: Implemented

Timer d'acceptation démarre maintenant:
- ✅ À la création de l'incident (pas à l'ouverture)
- ✅ State machine initialisé dès création
- ✅ Hot Potato principle respecté
- ✅ Zero temps mort

**Test**: 
http://localhost:3000/intervention/tt3xaiQwEeuAoTaeDuvDt

Le timer devrait déjà afficher ~1 minute écoulée car l'incident a été créé il y a 1 minute! ⏱️
