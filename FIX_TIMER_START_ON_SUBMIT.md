# Fix: Timer Démarre à la Soumission des Livrables

**Date**: 2025-11-12
**Issue**: Timers démarrent trop tôt (avant soumission des livrables)
**Status**: ✅ Fixed

---

## Principe Fondamental

**Le timer d'une phase démarre APRÈS la soumission des livrables de la phase précédente.**

### Philosophie

Le tech ne doit PAS être chronométré pendant qu'il remplit les livrables. Le timer démarre seulement quand il a terminé de documenter et commence le vrai travail.

**Exemple**:
```
Phase Arrivée:
  - Geofence enter détecté
  - ArrivalModal s'ouvre
  - Tech prend 4 photos (VIN, Odomètre, Unité, Dommages)
  - Tech révise les photos
  - Tech clique "Soumettre"
  - ✅ MAINTENANT le timer Pool démarre (diagnostic/réparation)
```

---

## Problème Identifié

### Ancien Comportement ❌

**Phase 1 (Arrivée)**:
```
1. Geofence enter → Transition ARRIVE
2. arrivalTime = new Date() ← Timer démarre IMMÉDIATEMENT
3. ArrivalModal s'ouvre
4. Tech prend photos (timer tourne en arrière-plan!)
5. Tech soumet photos → Transition START_POOL
6. Pool timer démarre
```

**Problème**: Le tech était chronométré pendant qu'il prenait les photos d'arrivée!

**Phase 4 (Finalisation)**:
```
1. Tous problèmes résolus → Transition SOLUTION_FOUND
2. finalizationStartTime = new Date() ← Timer démarre
3. finalizationDeadline = now + 10min ← Deadline stricte!
4. FinalizationModal s'ouvre
5. Tech prend photos finales + écrit rapport (timer tourne!)
6. Tech soumet → Transition COMPLETE
```

**Problème**: 
- Timer strict de 10 minutes pour finalisation (micro-gestion)
- Tech chronométré pendant qu'il écrit le rapport

### Nouveau Comportement ✅

**Phase 1 (Arrivée)**:
```
1. Geofence enter → Transition ARRIVE
2. arrivalTime = new Date() ← Timestamp arrivée physique seulement
3. ArrivalModal s'ouvre
4. Tech prend photos (PAS de timer qui tourne)
5. Tech révise et soumet photos → Transition START_POOL
6. poolStartTime = new Date() ← Timer Pool démarre MAINTENANT ✅
7. poolDeadline = now + poolTotalMinutes
```

**Avantage**: Le tech peut prendre son temps pour bien documenter l'arrivée.

**Phase 4 (Finalisation)**:
```
1. Tous problèmes résolus → Transition SOLUTION_FOUND
2. finalizationStartTime = new Date() ← Timestamp début finalisation
3. PAS de deadline stricte ← Pas de micro-gestion
4. FinalizationModal s'ouvre
5. Tech prend photos + écrit rapport (PAS de timer strict)
6. Tech soumet → Transition COMPLETE
7. completedTime = new Date()
8. finalizationDurationMinutes calculée (statistiques seulement)
```

**Avantage**: Le tech peut prendre le temps nécessaire pour bien finaliser.

---

## Flow Complet Corrigé

### 1. Acceptation (Préparation)

```
Action: Tech clique "Accepter"
API: POST /api/intervention/[id]/accept
  → Initialise state machine (état: TRAVELING)
  → Status: 'assigned'

État: TRAVELING
Timer: Aucun (déplacement pas chronométré strictement)
Livrables: Aucun
```

**Note**: Le déplacement n'est pas chronométré strictement. On track le GPS pour calculer distance/temps, mais pas de deadline.

### 2. Arrivée sur Site

```
Trigger: Geofence enter détecté
API: POST /api/intervention/[id]/transition
Body: { transition: 'ARRIVE' }

État: ARRIVED
Timer: Aucun (attente photos)
Context:
  - arrivalTime: Date (timestamp physique)
  - Pas de deadline calculée

Modal: ArrivalModal s'ouvre automatiquement
Livrables requis:
  - Photo VIN
  - Photo Odomètre
  - Photo Unité
  - Photo Dommages
```

**Tech actions**:
1. Prend les 4 photos
2. Révise les photos
3. Clique "Soumettre"

**Submit handler**:
```typescript
const handleArrivalSubmit = async (data: ArrivalData) => {
  // 1. Upload photos
  await uploadPhotos(data.photos);
  
  // 2. Transition START_POOL
  await executeTransition('START_POOL', {
    poolTotalMinutes: interventionType.diagnosticRepairPoolMinutes,
  });
  
  // ✅ Pool timer démarre MAINTENANT
};
```

### 3. Pool Diagnostic-Réparation

```
État: POOL_ACTIVE
Timer: ✅ DÉMARRE MAINTENANT
Context:
  - poolStartTime: new Date() ← Timer Pool démarre
  - poolDeadline: now + poolTotalMinutes
  - poolTotalMinutes: 60 (exemple)
  - poolMode: 'diagnostic'

Livrables requis:
  - Au moins 1 vidéo diagnostic
  - Vidéos réparation
  - Photos réparation (si problème résolu)
```

**Tech actions**:
1. Modal DiagnosticModal s'ouvre
2. Tech enregistre vidéo diagnostic (30-90s)
3. Tech soumet vidéo → Auto-open RepairModal
4. Tech enregistre vidéo réparation
5. Tech répond "Réglé? Oui/Non"
   - **OUI**: Photos réparation → Problème fermé
   - **NON**: Retour DiagnosticModal (nouveau cycle)
6. Tous problèmes résolés → Transition SOLUTION_FOUND

**Timer Pool**:
- Continue pendant diagnostic, réparation, photos
- Peut être mis en pause explicitement (appel aviseur)
- Peut dépasser (demande prolongation)

### 4. Finalisation

```
Trigger: Tous problèmes résolus
API: POST /api/intervention/[id]/transition
Body: { transition: 'SOLUTION_FOUND' }

État: FINALIZING
Timer: Aucun (pas de deadline stricte)
Context:
  - finalizationStartTime: Date (tracking seulement)
  - poolUsedMinutes: Temps total utilisé dans pool

Modal: FinalizationModal s'ouvre automatiquement
Livrables requis:
  - Photos finales (3+)
  - Rapport final (texte)
```

**Tech actions**:
1. Prend photos finales (état final véhicule)
2. Révise photos
3. Écrit rapport (sommaire intervention)
4. Clique "Soumettre"

**Submit handler**:
```typescript
const handleFinalizationSubmit = async (data: FinalizationData) => {
  // 1. Upload photos
  await uploadPhotos(data.photos);
  
  // 2. Soumettre rapport
  await submitReport(data.report);
  
  // 3. Transition COMPLETE
  await executeTransition('COMPLETE');
  
  // Intervention terminée ✅
};
```

### 5. Sortie de Zone (Completion)

```
État: COMPLETED
Timer: Aucun (intervention finie)
Context:
  - completedTime: Date
  - finalizationDurationMinutes: X (statistiques)
```

**Exit geofence**: Détecté automatiquement, pas de modal requis

---

## Changements dans le State Machine

### Type InterventionContext

**Avant**:
```typescript
export interface InterventionContext {
  // Phase 1: Arrivée
  arrivalTime?: Date;
  arrivalDeadline?: Date; // ← Deadline calculée dès arrivée
  
  // Pool
  poolStartTime?: Date;
  poolTotalMinutes?: number;
  
  // Phase 4: Finalisation
  finalizationStartTime?: Date;
  finalizationDeadline?: Date; // ← Deadline stricte 10min
}
```

**Après**:
```typescript
export interface InterventionContext {
  // Phase 1: Arrivée
  arrivalTime?: Date; // Timestamp physique seulement
  // Pas de deadline - attente photos
  
  // Pool
  poolStartTime?: Date; // Démarre à START_POOL (après photos arrivée)
  poolDeadline?: Date; // Calculée à START_POOL
  poolTotalMinutes?: number;
  
  // Phase 4: Finalisation
  finalizationStartTime?: Date; // Tracking seulement
  finalizationDurationMinutes?: number; // Statistiques
  // Pas de deadline stricte
}
```

### Transition ARRIVE

**Avant**:
```typescript
case 'ARRIVE':
  newState = 'ARRIVED';
  newContext.arrivalTime = new Date(); // Timer démarre
  newContext.arrivalDeadline = new Date(now + 20*60*1000); // Deadline 20min
  break;
```

**Après**:
```typescript
case 'ARRIVE':
  // Geofence enter détecté - ouvre ArrivalModal
  // Timer Phase 1 NE DÉMARRE PAS (attente photos)
  newState = 'ARRIVED';
  newContext.arrivalTime = new Date(); // Timestamp physique seulement
  // Pas de deadline - tech prend le temps nécessaire
  break;
```

### Transition START_POOL

**Avant**:
```typescript
case 'START_POOL':
  newState = 'POOL_ACTIVE';
  newContext.poolStartTime = new Date(); // Timer démarre
  newContext.poolTotalMinutes = payload?.poolTotalMinutes || 60;
  break;
```

**Après**:
```typescript
case 'START_POOL':
  // Photos Phase 1 soumises → Démarre Pool timer MAINTENANT
  if (!newContext.deliverablesSubmitted.phase1) {
    errors.push('Phase 1 deliverables not submitted');
  }

  newState = 'POOL_ACTIVE';
  newContext.poolStartTime = new Date(); // ✅ Timer Pool démarre MAINTENANT
  newContext.poolTotalMinutes = payload?.poolTotalMinutes || 60;
  newContext.poolDeadline = new Date(
    Date.now() + (newContext.poolTotalMinutes * 60 * 1000)
  ); // ✅ Deadline calculée MAINTENANT
  newContext.poolMode = 'diagnostic';
  newContext.currentIterationNumber = 1;
  break;
```

### Transition SOLUTION_FOUND

**Avant**:
```typescript
case 'SOLUTION_FOUND':
  newState = 'FINALIZING';
  newContext.finalizationStartTime = new Date(); // Timer démarre
  newContext.finalizationDeadline = new Date(now + 10*60*1000); // Deadline 10min
  break;
```

**Après**:
```typescript
case 'SOLUTION_FOUND':
  // Tous problèmes résolus → Ouvre FinalizationModal
  // Pas de timer strict (juste tracking)
  newState = 'FINALIZING';
  newContext.poolUsedMinutes = calculatePoolElapsed(context);
  newContext.finalizationStartTime = new Date(); // Timestamp début
  // Pas de deadline stricte - pas de micro-gestion
  break;
```

### Transition COMPLETE

**Avant**:
```typescript
case 'COMPLETE':
  newState = 'COMPLETED';
  newContext.completedTime = new Date();
  break;
```

**Après**:
```typescript
case 'COMPLETE':
  // Photos finales + rapport soumis → Intervention terminée
  if (!newContext.deliverablesSubmitted.phase4) {
    errors.push('Phase 4 deliverables not submitted');
  }

  newState = 'COMPLETED';
  newContext.completedTime = new Date();
  
  // Calcule durée finalisation (statistiques)
  if (newContext.finalizationStartTime) {
    const duration = (Date.now() - newContext.finalizationStartTime.getTime()) / 1000 / 60;
    newContext.finalizationDurationMinutes = duration;
  }
  break;
```

---

## Timers Summary

### Phases avec Timer Strict

**Pool (Diagnostic + Réparation)**:
- ✅ Timer strict avec deadline
- Démarre: Après soumission photos arrivée
- Termine: Quand tous problèmes résolus
- Peut dépasser: Oui (demande prolongation)
- Monitoring: Pool progress modal (50%, 90%, 100%)

### Phases SANS Timer Strict

**Préparation (Acceptance → Départ)**:
- ❌ Pas de timer strict
- Tracking: GPS pour distance/temps
- Livrables: Acceptation + readiness check

**Arrivée (Documentation Initiale)**:
- ❌ Pas de timer strict
- Timestamp: arrivalTime (arrivée physique)
- Livrables: 4 photos (VIN, Odo, Unité, Dommages)
- Philosophie: Tech prend le temps de bien documenter

**Finalisation**:
- ❌ Pas de timer strict
- Timestamp: finalizationStartTime (début finalisation)
- Durée: Calculée pour statistiques seulement
- Livrables: Photos finales + rapport
- Philosophie: Tech prend le temps de bien finaliser

**Déplacement (Traveling)**:
- ❌ Pas de timer strict
- Tracking: GPS heartbeat (120s) pour distance/temps
- Monitoring: Si trop long → Alert dispatcher
- Pas de deadline rigide (trafic, météo, etc.)

---

## Benefits

### 1. Pas de Chronomètre Pendant Documentation

**Avant**: Tech stressé pendant qu'il prend photos (timer tourne)

**Après**: Tech peut prendre son temps pour bien documenter

### 2. Timer Démarre au Bon Moment

**Pool timer** démarre quand tech commence vraiment le travail (diagnostic/réparation), pas pendant qu'il prend des photos.

### 3. Finalisation Sans Pression

**Pas de deadline 10 minutes** pour écrire le rapport. Le tech peut prendre le temps de bien expliquer ce qui a été fait.

### 4. Statistiques Précises

**Durées calculées** reflètent le vrai temps de travail:
- `poolUsedMinutes`: Temps diagnostic + réparation (excluant pauses)
- `finalizationDurationMinutes`: Temps finalisation
- `totalInterventionTime`: Acceptation → Completion

### 5. Aligné avec Philosophie MAD

**Principe**: Aide le tech, ne le micro-gère pas.

- Timer strict seulement où nécessaire (pool)
- Flexibilité ailleurs (arrivée, finalisation)
- Focus sur qualité, pas vitesse

---

## Testing Checklist

### Phase Arrivée

- [ ] Enter geofence → État: ARRIVED
- [ ] Vérifier: Pas de timer actif
- [ ] ArrivalModal s'ouvre
- [ ] Prendre 4 photos (prendre le temps)
- [ ] Vérifier: Toujours pas de timer
- [ ] Soumettre photos
- [ ] Vérifier: Pool timer démarre MAINTENANT ✅
- [ ] Vérifier: poolStartTime dans context

### Phase Pool

- [ ] Pool timer visible et actif
- [ ] poolDeadline calculée correctement
- [ ] DiagnosticModal s'ouvre
- [ ] Enregistrer vidéo
- [ ] Soumettre → RepairModal s'ouvre
- [ ] Pool timer continue pendant tout le flow
- [ ] Résoudre problème
- [ ] Transition SOLUTION_FOUND
- [ ] Vérifier: poolUsedMinutes calculés correctement

### Phase Finalisation

- [ ] État: FINALIZING
- [ ] Vérifier: Pas de deadline stricte
- [ ] FinalizationModal s'ouvre
- [ ] Prendre photos finales (prendre le temps)
- [ ] Écrire rapport (prendre le temps)
- [ ] Soumettre
- [ ] Transition COMPLETE
- [ ] Vérifier: finalizationDurationMinutes calculée

---

## Files Modified

- ✅ `lib/services/intervention-state-machine.ts` - Timer logic corrected
  - InterventionContext: Removed arrivalDeadline, added poolDeadline
  - Transition ARRIVE: No timer start
  - Transition START_POOL: Timer starts + deadline calculated
  - Transition SOLUTION_FOUND: No strict deadline
  - Transition COMPLETE: Duration calculated

---

## ✅ Status: Fixed

Les timers démarrent maintenant au bon moment:
- **Arrivée**: Pas de timer (photos peuvent prendre le temps nécessaire)
- **Pool**: Timer démarre APRÈS soumission photos arrivée ✅
- **Finalisation**: Pas de timer strict (rapport peut prendre le temps nécessaire)

**Le tech peut se concentrer sur la qualité de son travail, pas sur le chronomètre!** ⏱️ → 🎯
