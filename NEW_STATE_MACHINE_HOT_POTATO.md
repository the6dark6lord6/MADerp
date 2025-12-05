# New State Machine - Hot Potato Architecture

**Date**: 2025-11-12
**Principe**: Timer pour CHAQUE phase - Zero temps mort
**Status**: 📋 Specification Complete - Ready for Implementation

---

## 🔥 Principe Hot Potato - Refined

**Règle d'Or**: Chaque phase a un timer avec deadline. Pas de temps mort entre phases.

**Objectif**: Pousser le tech à ne pas perdre de temps entre et pendant chaque étape. Le timer crée un sentiment d'urgence qui maintient le momentum.

---

## États du State Machine

### Nouveaux États (7 états)

```typescript
export type InterventionState = 
  | 'PENDING_ACCEPTANCE'  // Tech doit accepter/refuser (10 min)
  | 'TRAVELING_TO_SITE'   // En route vers site (estimé + tolérance)
  | 'ASSESSING'           // Prise en charge: photos + discussion (20 min)
  | 'DIAGNOSING'          // Vidéo hypothèse diagnostic (configurable)
  | 'REPAIRING'           // Réparation du problème (configurable)
  | 'FINALIZING'          // Photos finales + rapport (15 min)
  | 'TRAVELING_TO_BASE'   // Retour au point de service (estimé + tolérance)
  | 'COMPLETED';          // Terminé
```

### Ancien vs Nouveau

**Avant** (4 états):
```
TRAVELING → ARRIVED → POOL_ACTIVE → FINALIZING → COMPLETED
```

**Après** (7 états):
```
PENDING_ACCEPTANCE 
  → TRAVELING_TO_SITE 
  → ASSESSING 
  → DIAGNOSING 
  → REPAIRING 
  → FINALIZING 
  → TRAVELING_TO_BASE 
  → COMPLETED
```

---

## Phase 1: PENDING_ACCEPTANCE

### Timer
- **Durée**: 10 minutes
- **Démarre**: Quand incident assigné au tech
- **Se termine**: Tech clique "Accepter" ou "Refuser"

### Modals
**À 100% (10 min écoulées)**:
```
┌─────────────────────────────────────────┐
│ ⏰ Temps d'Acceptation Écoulé           │
├─────────────────────────────────────────┤
│                                         │
│ Intervention assignée il y a 10 min     │
│                                         │
│ Pourquoi pas accepté?                   │
│                                         │
│ [ ] Trop loin de ma position            │
│                                         │
│ [ ] Pas disponible actuellement         │
│                                         │
│ [ ] Pas l'expertise requise             │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Soumettre]                             │
└─────────────────────────────────────────┘
```

**Action**: Notify dispatcher - "Tech n'a pas accepté, raison: [X]"

### Transitions
- `ACCEPT` → `TRAVELING_TO_SITE`
- `REFUSE` → Retourne à dispatcher

---

## Phase 2: TRAVELING_TO_SITE

### Timer
- **Durée**: GPS estimated time + tolérance (ex. 30%)
- **Démarre**: Quand tech quitte geofence point de service
- **Se termine**: Tech entre geofence site intervention

### Modals

**Exception**: Si distance < 30 km → Pas de modals 50%/90%

**À 50% (si distance ≥30km)**:
```
┌─────────────────────────────────────────┐
│ 🚗 Déplacement - Point de Contrôle      │
├─────────────────────────────────────────┤
│                                         │
│ Temps estimé: 45 min                    │
│ Temps écoulé: 23 min (50%)              │
│                                         │
│ Comment se passe le voyage?             │
│                                         │
│ [ ] Tout va bien, en route             │
│                                         │
│ [ ] Trafic dense, légèrement retardé   │
│                                         │
│ [ ] Conditions météo difficiles        │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 90% (si distance ≥30km)**:
```
┌─────────────────────────────────────────┐
│ 🚗 Déplacement - Presque Arrivé         │
├─────────────────────────────────────────┤
│                                         │
│ Temps estimé: 45 min                    │
│ Temps écoulé: 41 min (90%)              │
│                                         │
│ Status?                                 │
│                                         │
│ [ ] J'arrive dans quelques minutes     │
│                                         │
│ [ ] Difficulté à trouver l'adresse     │
│                                         │
│ [ ] Besoin directions du client        │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 100%**:
```
┌─────────────────────────────────────────┐
│ ⏰ Temps de Déplacement Écoulé          │
├─────────────────────────────────────────┐
│                                         │
│ Temps estimé: 45 min                    │
│ Temps utilisé: 45 min                   │
│                                         │
│ Que se passe-t-il?                      │
│                                         │
│ [ ] Perdu / Difficulté à trouver        │
│                                         │
│ [ ] Problème véhicule                   │
│                                         │
│ [ ] Urgence personnelle                 │
│                                         │
│ [📹 Vidéo Justification Obligatoire]   │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Demander +15 min]                      │
└─────────────────────────────────────────┘
```

**Action**: Notify dispatcher + Vidéo requise si 100%

---

## Phase 3: ASSESSING

### Timer
- **Durée**: 15 min + 5 min tolérance = **20 min total**
- **Démarre**: Geofence enter site (arrivée physique)
- **Se termine**: Photos assessment soumises

### Modals

**PAS de 50% ni 90%** - Seulement modal spécial à 100%

**À 100% (20 min écoulées)**:
```
┌─────────────────────────────────────────┐
│ ⏰ Temps de Prise en Charge Écoulé      │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 20 minutes                │
│ Temps utilisé: 20 minutes               │
│                                         │
│ Que se passe-t-il?                      │
│                                         │
│ [🔍 Difficulté à trouver équipement]   │
│    (Client doit préciser localisation)  │
│                                         │
│ [🚧 Difficulté à accéder au lieu]      │
│    (Guerite, sécurité, attente accès)  │
│                                         │
│ [⏱️ Besoin de +5 minutes]              │
│    (Discussion prolongée avec client)   │
│                                         │
│ [📝 Autre: ____________________]        │
│                                         │
│ [Demander +5 min]                       │
└─────────────────────────────────────────┘
```

**Actions selon le choix**:

1. **Difficulté équipement**:
   - → Notify dispatcher: "Tech ne trouve pas l'équipement sur site"
   - → Dispatcher appelle client pour préciser localisation
   - → +5 min accordées automatiquement

2. **Difficulté accès**:
   - → Notify dispatcher URGENTLY: "Tech bloqué à l'entrée"
   - → Dispatcher appelle client IMMÉDIATEMENT pour faciliter accès
   - → +5 min accordées automatiquement

3. **Besoin +5 min**:
   - → Notify dispatcher: "Tech demande prolongation assessment"
   - → +5 min accordées

4. **Autre**:
   - → Texte libre enregistré
   - → Notify dispatcher avec raison custom
   - → +5 min accordées

### Livrables
- Photo VIN
- Photo Odomètre  
- Photo Unité
- Photo Dommages préexistants
- Discussion avec client (contexte)

---

## Phase 4: DIAGNOSING

### Timer
- **Durée**: Configurable par type d'intervention (ex. 30 min)
- **Démarre**: Photos assessment soumises
- **Se termine**: Vidéo diagnostic soumise

### Configuration Admin
```typescript
interventionType: {
  name: "Alternateur défectueux",
  diagnosticMinutes: 30,        // ← Configurable
  diagnosticToleranceMinutes: 10,
  repairMinutes: 45,
  repairToleranceMinutes: 15,
}
```

### Modals

**À 50%**:
```
┌─────────────────────────────────────────┐
│ 🔍 Diagnostic - Point de Contrôle       │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 30 minutes                │
│ Temps utilisé: 15 minutes (50%)         │
│                                         │
│ Comment avance le diagnostic?           │
│                                         │
│ [ ] Hypothèse identifiée, presque prêt  │
│                                         │
│ [ ] Besoin de plus de tests             │
│                                         │
│ [ ] Problème plus complexe que prévu    │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 90%**:
```
┌─────────────────────────────────────────┐
│ 🔍 Diagnostic - Presque Terminé         │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 30 minutes                │
│ Temps utilisé: 27 minutes (90%)         │
│                                         │
│ Status du diagnostic?                   │
│                                         │
│ [ ] Presque terminé                     │
│                                         │
│ [ ] Besoin de quelques minutes de plus  │
│                                         │
│ [ ] Complexité inattendue               │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 100%**:
```
┌─────────────────────────────────────────┐
│ ⏰ Temps de Diagnostic Écoulé           │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 30 minutes                │
│ Temps utilisé: 30 minutes               │
│                                         │
│ Que se passe-t-il?                      │
│                                         │
│ [ ] Problème plus complexe que prévu    │
│                                         │
│ [ ] Besoin avis aviseur technique       │
│                                         │
│ [ ] Équipement manquant pour test       │
│                                         │
│ [📹 Vidéo Justification Obligatoire]   │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ Prolongation demandée: [10] minutes     │
│                                         │
│ [Demander Prolongation]                 │
└─────────────────────────────────────────┘
```

**Action**: Notify dispatcher + Vidéo requise si 100%

### Livrables
- Vidéo diagnostic (30-90s)
- Hypothèse de cause du bris

---

## Phase 5: REPAIRING

### Timer
- **Durée**: Configurable par type d'intervention (ex. 45 min)
- **Démarre**: Vidéo diagnostic soumise
- **Se termine**: "Réglé? Oui" + Photos réparation soumises

### Modals

**À 50%**:
```
┌─────────────────────────────────────────┐
│ 🔧 Réparation - Point de Contrôle       │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 45 minutes                │
│ Temps utilisé: 23 minutes (50%)         │
│                                         │
│ Comment avance la réparation?           │
│                                         │
│ [ ] Tout va bien, en cours              │
│                                         │
│ [ ] Plus long que prévu                 │
│                                         │
│ [ ] Complication découverte             │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 90%**:
```
┌─────────────────────────────────────────┐
│ 🔧 Réparation - Presque Terminée        │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 45 minutes                │
│ Temps utilisé: 41 minutes (90%)         │
│                                         │
│ Status de la réparation?                │
│                                         │
│ [ ] Presque terminée                    │
│                                         │
│ [ ] Besoin de quelques minutes          │
│                                         │
│ [ ] Tests finaux en cours               │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 100%**:
```
┌─────────────────────────────────────────┐
│ ⏰ Temps de Réparation Écoulé           │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 45 minutes                │
│ Temps utilisé: 45 minutes               │
│                                         │
│ Que se passe-t-il?                      │
│                                         │
│ [ ] Réparation plus complexe que prévu  │
│                                         │
│ [ ] Pièce ne fonctionne pas correctement│
│                                         │
│ [ ] Besoin équipement additionnel       │
│                                         │
│ [📹 Vidéo Justification Obligatoire]   │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ Prolongation demandée: [15] minutes     │
│                                         │
│ [Demander Prolongation]                 │
└─────────────────────────────────────────┘
```

**Action**: Notify dispatcher + Vidéo requise si 100%

### Livrables
- Vidéo réparation (30-90s)
- Photos réparation (si résolu)
- Réponse "Réglé? Oui/Non"

### Multi-Problèmes

Si "Réglé? Non" → Retour à DIAGNOSING avec **nouveau timer**:
```
Problème #1:
  - Cycle 1: DIAGNOSING (30 min) → REPAIRING (45 min) → Non résolu
  - Cycle 2: DIAGNOSING (30 min) → REPAIRING (45 min) → Résolu ✅

Problème #2:
  - Cycle 1: DIAGNOSING (30 min) → REPAIRING (45 min) → Résolu ✅
```

Chaque cycle a son propre timer.

---

## Phase 6: FINALIZING

### Timer
- **Durée**: 15 minutes (standard)
- **Démarre**: Tous problèmes résolus
- **Se termine**: Photos finales + rapport soumis

### Modals

**À 50%**:
```
┌─────────────────────────────────────────┐
│ 📝 Finalisation - Point de Contrôle     │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 15 minutes                │
│ Temps utilisé: 8 minutes (50%)          │
│                                         │
│ Comment avance la finalisation?         │
│                                         │
│ [ ] Photos prises, rédaction rapport    │
│                                         │
│ [ ] Discussion finale avec client       │
│                                         │
│ [ ] Besoin de plus de temps             │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 90%**:
```
┌─────────────────────────────────────────┐
│ 📝 Finalisation - Presque Terminée      │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 15 minutes                │
│ Temps utilisé: 14 minutes (90%)         │
│                                         │
│ Status?                                 │
│                                         │
│ [ ] Presque terminé                     │
│                                         │
│ [ ] Derniers détails du rapport         │
│                                         │
│ [ ] Besoin quelques minutes             │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 100%**:
```
┌─────────────────────────────────────────┐
│ ⏰ Temps de Finalisation Écoulé         │
├─────────────────────────────────────────┤
│                                         │
│ Temps alloué: 15 minutes                │
│ Temps utilisé: 15 minutes               │
│                                         │
│ Que se passe-t-il?                      │
│                                         │
│ [ ] Rapport plus détaillé nécessaire    │
│                                         │
│ [ ] Client demande explications         │
│                                         │
│ [ ] Photos supplémentaires requises     │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ Prolongation: [5] minutes               │
│                                         │
│ [Demander Prolongation]                 │
└─────────────────────────────────────────┘
```

### Livrables
- Photos finales (3+)
- Rapport final (texte libre)

---

## Phase 7: TRAVELING_TO_BASE

### Timer
- **Durée**: GPS estimated time + tolérance (miroir de Travel Forth)
- **Démarre**: Exit geofence site intervention
- **Se termine**: Enter geofence point de service

### Modals

**Même logique que TRAVELING_TO_SITE**:
- Exception <30km: Pas de modals 50%/90%
- Si ≥30km: Modals 50%, 90%, 100%

**À 50% (si distance ≥30km)**:
```
┌─────────────────────────────────────────┐
│ 🚗 Retour - Point de Contrôle           │
├─────────────────────────────────────────┤
│                                         │
│ Temps estimé: 45 min                    │
│ Temps écoulé: 23 min (50%)              │
│                                         │
│ Comment se passe le retour?             │
│                                         │
│ [ ] Tout va bien, en route             │
│                                         │
│ [ ] Trafic dense                        │
│                                         │
│ [ ] Arrêt prévu (essence, etc.)         │
│                                         │
│ [ ] Autre: _____________________        │
│                                         │
│ [Continuer]                             │
└─────────────────────────────────────────┘
```

**À 90% et 100%**: Similaires à Travel Forth

---

## Context Structure

```typescript
export interface InterventionContext {
  incidentId: string;
  state: InterventionState;
  
  // Phase 0: Acceptance
  acceptanceDeadline?: Date;
  acceptanceStartTime?: Date;
  
  // Phase 1: Travel Forth
  travelForthStartTime?: Date;
  travelForthEstimatedMinutes?: number;
  travelForthToleranceMinutes?: number;
  travelForthDeadline?: Date;
  travelForthDistanceKm?: number;
  
  // Phase 2: Assessment
  assessmentStartTime?: Date;
  assessmentMinutes: number; // 15
  assessmentToleranceMinutes: number; // 5
  assessmentDeadline?: Date;
  
  // Phase 3: Diagnostic
  diagnosticStartTime?: Date;
  diagnosticMinutes?: number; // Configurable par type
  diagnosticToleranceMinutes?: number;
  diagnosticDeadline?: Date;
  currentDiagnosticCycle?: number;
  
  // Phase 4: Repair
  repairStartTime?: Date;
  repairMinutes?: number; // Configurable par type
  repairToleranceMinutes?: number;
  repairDeadline?: Date;
  currentRepairCycle?: number;
  
  // Phase 5: Finalization
  finalizationStartTime?: Date;
  finalizationMinutes: number; // 15
  finalizationDeadline?: Date;
  
  // Phase 6: Travel Back
  travelBackStartTime?: Date;
  travelBackEstimatedMinutes?: number;
  travelBackToleranceMinutes?: number;
  travelBackDeadline?: Date;
  
  // Completion
  completedTime?: Date;
  
  // Livrables
  deliverablesSubmitted: {
    acceptance: boolean;
    assessment: boolean;
    diagnostic: boolean;
    repair: boolean;
    finalization: boolean;
  };
  
  // Multi-problems tracking
  problems?: ProblemCycle[];
}

interface ProblemCycle {
  problemNumber: number;
  description: string;
  cycles: {
    cycleNumber: number;
    diagnosticStartTime: Date;
    diagnosticDuration: number;
    repairStartTime: Date;
    repairDuration: number;
    resolved: boolean;
  }[];
  resolved: boolean;
}
```

---

## Transitions

```typescript
export type StateTransition = 
  | 'ACCEPT'                  // PENDING_ACCEPTANCE → TRAVELING_TO_SITE
  | 'REFUSE'                  // PENDING_ACCEPTANCE → (retour dispatcher)
  | 'ARRIVE_AT_SITE'          // TRAVELING_TO_SITE → ASSESSING
  | 'COMPLETE_ASSESSMENT'     // ASSESSING → DIAGNOSING
  | 'COMPLETE_DIAGNOSTIC'     // DIAGNOSING → REPAIRING
  | 'COMPLETE_REPAIR'         // REPAIRING → (si résolu) FINALIZING ou (si non) DIAGNOSING
  | 'COMPLETE_FINALIZATION'   // FINALIZING → TRAVELING_TO_BASE
  | 'ARRIVE_AT_BASE'          // TRAVELING_TO_BASE → COMPLETED
  | 'REQUEST_EXTENSION';      // N'importe quel état → Demande prolongation
```

---

## Modal Progress System

### Calcul du pourcentage

```typescript
function calculatePhaseProgress(context: InterventionContext): number {
  const now = Date.now();
  const startTime = getPhaseStartTime(context);
  const deadline = getPhaseDeadline(context);
  
  if (!startTime || !deadline) return 0;
  
  const elapsed = now - startTime.getTime();
  const total = deadline.getTime() - startTime.getTime();
  
  return Math.min(100, (elapsed / total) * 100);
}
```

### Déclenchement des modals

```typescript
// Dans useInterventionPrompts hook
useEffect(() => {
  const progress = calculatePhaseProgress(context);
  const state = context.state;
  
  // Règle exception: Travel < 30km
  if ((state === 'TRAVELING_TO_SITE' || state === 'TRAVELING_TO_BASE') 
      && context.travelForthDistanceKm < 30) {
    // Pas de modals 50%/90%, seulement 100%
    if (progress >= 100 && !modalShown100) {
      openModal('progress', { progress: 100, state });
      setModalShown100(true);
    }
    return;
  }
  
  // Règle spéciale: Assessment pas de 50%/90%
  if (state === 'ASSESSING') {
    if (progress >= 100 && !modalShown100) {
      openModal('assessment-extended', { progress: 100 });
      setModalShown100(true);
    }
    return;
  }
  
  // Règle normale: 50%, 90%, 100%
  if (progress >= 50 && !modalShown50) {
    openModal('progress', { progress: 50, state });
    setModalShown50(true);
  }
  else if (progress >= 90 && !modalShown90) {
    openModal('progress', { progress: 90, state });
    setModalShown90(true);
  }
  else if (progress >= 100 && !modalShown100) {
    openModal('progress', { progress: 100, state });
    setModalShown100(true);
  }
}, [context, position, openModal]);
```

---

## Configuration Admin

### Intervention Types

```typescript
export const interventionType = sqliteTable('intervention_type', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  
  // Assessment (fixe pour tous)
  assessmentMinutes: integer('assessment_minutes').notNull().default(15),
  assessmentToleranceMinutes: integer('assessment_tolerance_minutes').notNull().default(5),
  
  // Diagnostic (configurable)
  diagnosticMinutes: integer('diagnostic_minutes').notNull().default(30),
  diagnosticToleranceMinutes: integer('diagnostic_tolerance_minutes').notNull().default(10),
  
  // Repair (configurable)
  repairMinutes: integer('repair_minutes').notNull().default(45),
  repairToleranceMinutes: integer('repair_tolerance_minutes').notNull().default(15),
  
  // Finalization (fixe pour tous)
  finalizationMinutes: integer('finalization_minutes').notNull().default(15),
});
```

**Interface Admin**:
```
Alternateur défectueux
  Diagnostic: [30] min + [10] min tolérance
  Réparation: [45] min + [15] min tolérance

Freins usés
  Diagnostic: [20] min + [5] min tolérance
  Réparation: [60] min + [20] min tolérance
```

---

## Benefits

### 1. Zero Temps Mort
Chaque phase a un timer. Le tech est toujours conscient du temps.

### 2. Accountability
Si dépassement, raison requise avec catégories claires + option "Autre".

### 3. Dispatcher Notifications
Dispatcher notifié en temps réel des problèmes (accès, équipement, retard).

### 4. Flexibilité
Prolongations possibles avec justification. Pas de blocage rigide.

### 5. Statistiques Précises
Durées par phase trackées → Amélioration continue des estimations.

### 6. Adaptabilité
Exception <30km pour travel évite modals inutiles.
Assessment modal spécial pour situations typiques.

---

## Implementation Priority

### Phase 1 (Critique)
1. Nouveau state machine avec 7 états
2. Context avec timers par phase
3. Transitions de base
4. Modal PoolProgressModal conditionnel au state

### Phase 2 (Important)
5. Modal AssessmentExtended (3 boutons)
6. Exception <30km pour travel
7. Configuration admin diagnostic/repair minutes
8. Multi-problèmes avec cycles séparés

### Phase 3 (Nice to Have)
9. Analytics par phase
10. Prédiction temps basée sur historique
11. Auto-ajustement tolérance selon conditions

---

## ✅ Status: Specification Complete

Architecture "Hot Potato" complète avec:
- ✅ 7 états séparés (une phase = un état)
- ✅ Timer pour chaque phase
- ✅ Modals 50%/90%/100% conditionnels
- ✅ Exception <30km pour travel
- ✅ Modal spécial Assessment (3 boutons)
- ✅ Option "Autre" partout
- ✅ Configuration admin pour diagnostic/repair
- ✅ Multi-problèmes avec cycles séparés

**Ready for implementation!** 🚀
