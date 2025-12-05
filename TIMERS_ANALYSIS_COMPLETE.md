# ⏱️ Analyse Complète: Timers Séparés & Configurables

## Date: 2025-11-19

## ✅ CONFIRMATION: L'Architecture EST Correcte

Après analyse approfondie, je confirme que **les timers de diagnostic et réparation sont DÉJÀ séparés, indépendants, et configurables par type d'intervention**.

---

## 📊 Architecture Actuelle (CONFORME)

### 1️⃣ Database - Configuration par Type d'Intervention

**Table: `intervention_type`**
```sql
CREATE TABLE intervention_type (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  
  -- Phase 2: Assessment (TEMPS FIXE - même pour tous)
  assessmentMinutes INTEGER DEFAULT 15,
  assessmentToleranceMinutes INTEGER DEFAULT 5,
  
  -- Phase 3: Diagnostic (CONFIGURABLE PAR TYPE)
  diagnosticMinutes INTEGER DEFAULT 30,              ← Ajustable selon complexité
  diagnosticToleranceMinutes INTEGER DEFAULT 10,
  
  -- Phase 4: Repair (CONFIGURABLE PAR TYPE)
  repairMinutes INTEGER DEFAULT 45,                  ← Ajustable selon type
  repairToleranceMinutes INTEGER DEFAULT 15,
  
  -- Phase 5: Finalization (TEMPS FIXE - même pour tous)
  finalizationMinutes INTEGER DEFAULT 15,
  
  -- ...autres champs
);
```

**Exemples Contextuels:**
```
Type: "Changement Alternateur"
  diagnosticMinutes: 15 min  (problème généralement évident)
  repairMinutes: 30 min      (procédure standard)

Type: "Problème Transmission"
  diagnosticMinutes: 45 min  (investigation complexe)
  repairMinutes: 90 min      (réparation longue)

Type: "Pneu Crevé"
  diagnosticMinutes: 5 min   (diagnostic visuel immédiat)
  repairMinutes: 20 min      (changement rapide)

Type: "Problème Électrique Intermittent"
  diagnosticMinutes: 60 min  (très difficile à diagnostiquer)
  repairMinutes: 45 min      (une fois trouvé, réparation standard)
```

**Bénéfice:** Chaque type d'intervention a des temps **réalistes** selon la complexité habituelle.

---

### 2️⃣ State Machine - Deux Timers Complètement Indépendants

**InterventionContext** (ligne 70-82):
```typescript
// Phase 3: Diagnostic - TIMER #1
diagnosticStartTime?: Date;           // Quand diagnostic commence
diagnosticMinutes?: number;           // Ex: 30 min (selon type)
diagnosticToleranceMinutes?: number;  // Ex: +10 min buffer
diagnosticDeadline?: Date;            // Calculé: start + (30 + 10) min
currentDiagnosticCycle?: number;      // Compteur cycles

// Phase 4: Repair - TIMER #2 (SÉPARÉ)
repairStartTime?: Date;               // Quand réparation commence
repairMinutes?: number;               // Ex: 45 min (selon type)
repairToleranceMinutes?: number;      // Ex: +15 min buffer
repairDeadline?: Date;                // Calculé: start + (45 + 15) min
currentRepairCycle?: number;          // Compteur cycles
```

**Les deux timers sont:**
- ✅ Complètement indépendants (démarrent à des moments différents)
- ✅ Configurables séparément (30 min diag, 45 min repair)
- ✅ Trackés séparément (cycle counters séparés)
- ✅ **RESET** entre les phases (repair timer démarre à 0, pas continue from diag)

---

### 3️⃣ Flow Temporel des Timers

```
📍 ASSESSING (photos + discussion client)
  Timer: assessmentMinutes (15 min fixe)
  ↓
✅ Tech soumet photos → COMPLETE_ASSESSMENT
  ↓
🔍 DIAGNOSING démarre
  ├─ diagnosticStartTime = NOW
  ├─ diagnosticMinutes = 30 (selon type)
  ├─ diagnosticToleranceMinutes = 10
  └─ diagnosticDeadline = NOW + 40 min
  
  [Tech investigate, enregistre vidéo hypothèse]
  ↓
✅ Tech soumet vidéo diagnostic → COMPLETE_DIAGNOSTIC
  ↓
🔧 REPAIRING démarre (TIMER RESET!)
  ├─ repairStartTime = NOW  ← NOUVEAU DÉPART, pas continuation
  ├─ repairMinutes = 45 (selon type)
  ├─ repairToleranceMinutes = 15
  └─ repairDeadline = NOW + 60 min  ← Indépendant du diagnostic
  
  [Tech effectue réparation, prend photos]
  ↓
✅ Tech soumet "Réglé? OUI" + photos → COMPLETE_REPAIR
  ↓
📝 FINALIZING démarre
  └─ finalizationMinutes = 15 min (fixe)
```

**Exemple Timeline Concrète:**
```
14:00 - DIAGNOSING démarre (30 min + 10 tolérance)
  └─ Deadline: 14:40
  
14:25 - Tech soumet vidéo diagnostic
        (25 min utilisées, 15 min économisées)
        
14:25 - REPAIRING démarre (45 min + 15 tolérance)
  └─ Deadline: 15:25  ← ATTENTION: Pas 14:55!
        Le timer repair NE CONTINUE PAS du diagnostic
        C'est un NOUVEAU timer qui démarre à 0
        
15:10 - Tech termine réparation
        (45 min utilisées, 15 min économisées)
        
15:10 - FINALIZING démarre (15 min)
  └─ Deadline: 15:25
  
15:22 - Tech soumet rapport vocal
        ✅ Intervention complétée
```

**Point Clé:** Le tech qui termine diagnostic rapidement **ne perd pas** son temps économisé. Le timer repair démarre frais à 0.

---

### 4️⃣ Service de Configuration

**Fichier:** `lib/services/intervention-config.ts`

**Fonction:** `getTimingConfigForIncident(incident)`

**Logique de récupération:**
```typescript
1. Cherche config spécifique au interventionTypeId de l'incident
   └─ Si trouvé: Utilise ces valeurs
   
2. Sinon, cherche config globale (interventionTypeId = null)
   └─ Si trouvé: Utilise ces valeurs
   
3. Sinon, utilise DEFAULT_TIMING_CONFIG hardcodé:
   {
     diagnosticMinutes: 30,
     diagnosticToleranceMinutes: 10,
     repairMinutes: 45,
     repairToleranceMinutes: 15,
     finalizationMinutes: 15,
     poolTotalMinutes: 90  // ← LEGACY (voir ci-dessous)
   }
```

**Hiérarchie (Priority Order):**
1. **Type-specific** (priorité max)
2. **Global config** (fallback)
3. **Hardcoded defaults** (dernier recours)

---

## 🗑️ Vestiges "Pool" (Legacy Code)

### Champs qui Créent Confusion

**Dans InterventionContext:**
```typescript
// Pool (diagnostic + réparation) - LEGACY CONCEPT
poolStartTime?: Date;          // ← Toujours set, mais...
poolPausedTime?: Date;         // ← Pas vraiment utilisé
poolTotalMinutes?: number;     // ← NE CONTRÔLE PAS les timers diag/repair!
poolUsedMinutes?: number;      // ← Tracking global seulement
poolMode?: 'diagnostic' | 'repair';  // ← Indicateur de phase actuelle
```

**Dans intervention_type schema:**
```sql
diagnosticRepairPoolMinutes INTEGER DEFAULT 60,  -- LEGACY, pas utilisé
arrivalDocMinutes INTEGER DEFAULT 15,            -- LEGACY, remplacé par assessmentMinutes
arrivalDocToleranceMinutes INTEGER DEFAULT 5,    -- LEGACY
```

### Ce Qu'ils Font Vraiment

**poolStartTime / poolTotalMinutes / poolUsedMinutes:**
- ❌ **NE CONTRÔLENT PAS** les timers de DIAGNOSING et REPAIRING
- ✅ **TRACKING GLOBAL** seulement (pour statistiques post-mortem)
- ✅ Permettent de calculer temps total passé en "mode travail actif"

**Utilisation actuelle:**
```typescript
// usePoolTimer.ts (ligne 38-45)
// Calcule le temps écoulé TOTAL depuis poolStartTime
const calculateElapsed = () => {
  const elapsed = (Date.now() - poolStartTime.getTime()) / 1000 / 60;
  return elapsed;  // Minutes totales en diag+repair combinés
};
```

**Résultat:**
- Si diagnostic prend 25 min
- Puis repair prend 40 min
- poolUsedMinutes = 65 min (tracking global)

**MAIS:**
- diagnosticDeadline = diagnosticStartTime + 40 min (indépendant)
- repairDeadline = repairStartTime + 60 min (indépendant)

---

## 🤔 Problème: PoolProgressModal

### Le Modal Est Mal Nommé

**Nom actuel:** `PoolProgressModal`
- ❌ Implique un pool de temps partagé entre diagnostic et repair
- ❌ Confusion avec les champs "pool" legacy
- ❌ Ne reflète pas qu'il y a 2 timers séparés

**Utilisation actuelle:**
```typescript
// useInterventionPrompts.ts
const poolTimer = usePoolTimer({
  poolTotalMinutes: 90,  // Total combiné des 2 phases
  poolStartTime: context?.poolStartTime,
});

// Si poolProgress >= 50%
openModal('pool-50', {
  progress: 50,
  elapsed: poolTimer.elapsedMinutes,  // Temps total (diag+repair)
  remaining: poolTimer.timeRemaining,
});
```

### Qu'est-ce Qui Se Passe Réellement?

**Scénario:**
```
poolTotalMinutes = 90 min (30 diag + 60 repair tolérance incluse)

DIAGNOSING démarre à 14:00
  └─ diagnosticDeadline = 14:40 (30 + 10 min)
  └─ poolTimer démarre aussi
  
14:20 - poolProgress = 22% (20/90 min)
14:45 - poolProgress = 50% (45/90 min) ← Modal 50% s'ouvre
        MAIS diagnostic deadline était 14:40!
        Tech est déjà en OVERDUE pour diagnostic
        
15:00 - poolProgress = 67% (60/90 min)
15:15 - poolProgress = 83% (75/90 min)
15:21 - poolProgress = 90% (81/90 min) ← Modal 90% s'ouvre
15:30 - poolProgress = 100% (90/90 min) ← Modal 100% s'ouvre
```

**Problème:**
- Les modals se basent sur le temps TOTAL (90 min)
- Mais les deadlines sont SÉPARÉES (40 min diag, 60 min repair)
- Résultat: Modals s'ouvrent au mauvais moment

---

## 🎯 Solution Recommandée

### Option A: Supprimer PoolProgressModal (Recommandé)

**Raison:**
1. ✅ Timer visuel déjà présent dans PhaseTimer
2. ✅ Tech voit countdown en temps réel
3. ✅ Breadcrumb montre progression
4. ⚠️ Modals 50%/90% = friction inutile
5. ✅ Modal 100% peut rester, mais par PHASE

**Code simplifié:**
```typescript
// useInterventionPrompts.ts - Modifier

// Supprimer poolTimer
// const poolTimer = usePoolTimer(...);  ← SUPPRIMER

// À la place, utiliser les timers par phase
const diagnosticTimer = usePhaseTimer(
  context?.diagnosticStartTime,
  context?.diagnosticDeadline
);

const repairTimer = usePhaseTimer(
  context?.repairStartTime,
  context?.repairDeadline
);

// Modal seulement à 100% (overdue critical)
if (state === 'DIAGNOSING' && diagnosticTimer.isOverdue) {
  openModal('diagnostic-overdue', {
    elapsed: diagnosticTimer.elapsedMinutes,
    deadline: diagnosticTimer.totalMinutes,
  });
}

if (state === 'REPAIRING' && repairTimer.isOverdue) {
  openModal('repair-overdue', {
    elapsed: repairTimer.elapsedMinutes,
    deadline: repairTimer.totalMinutes,
  });
}
```

---

### Option B: Renommer en PhaseProgressModal (Si on garde)

**Si tu veux garder les prompts 50%/90%/100%:**

1. **Renommer:**
   - `PoolProgressModal` → `PhaseProgressModal`
   - `usePoolTimer` → `usePhaseTimer` (déjà existant!)
   
2. **Utiliser timer de la phase active:**
```typescript
// useInterventionPrompts.ts
const activeTimer = getActiveTimer(state, context);
const timer = usePhaseTimer(activeTimer?.startTime, activeTimer?.deadlineTime);

// Modals contextuels par phase
if (state === 'DIAGNOSING' && timer.progress >= 50) {
  openModal('phase-progress', {
    phase: 'diagnostic',
    progress: 50,
    elapsed: timer.elapsedMinutes,
    remaining: timer.timeRemaining,
  });
}

if (state === 'REPAIRING' && timer.progress >= 50) {
  openModal('phase-progress', {
    phase: 'repair',
    progress: 50,
    elapsed: timer.elapsedMinutes,
    remaining: timer.timeRemaining,
  });
}
```

3. **Modifier modal content:**
```typescript
// PhaseProgressModal.tsx
const content = {
  diagnostic: {
    50: { title: 'Diagnostic - Mi-parcours', ... },
    90: { title: 'Diagnostic - Presque écoulé', ... },
    100: { title: 'Temps diagnostic écoulé!', ... },
  },
  repair: {
    50: { title: 'Réparation - Mi-parcours', ... },
    90: { title: 'Réparation - Presque écoulée', ... },
    100: { title: 'Temps réparation écoulé!', ... },
  },
}[phase][progress];
```

---

## 📝 Recommandations de Nettoyage

### 1. Renommer Champs Legacy

**Dans InterventionContext:**
```typescript
// AVANT (confus)
poolStartTime?: Date;
poolTotalMinutes?: number;
poolUsedMinutes?: number;
poolMode?: 'diagnostic' | 'repair';

// APRÈS (clair)
workStartTime?: Date;           // Quand travail actif commence
totalWorkMinutes?: number;      // Total estimé (stats)
usedWorkMinutes?: number;       // Temps réel utilisé (stats)
currentWorkPhase?: 'diagnostic' | 'repair';  // Phase actuelle
```

### 2. Supprimer Champs Inutilisés

**Dans intervention_type schema:**
```sql
-- À SUPPRIMER ou marquer deprecated
diagnosticRepairPoolMinutes  -- Pas utilisé
arrivalDocMinutes            -- Remplacé par assessmentMinutes
arrivalDocToleranceMinutes   -- Remplacé par assessmentToleranceMinutes
```

### 3. Clarifier Documentation

**Dans project_rules:**
```markdown
❌ ANCIEN: "Pool diagnostic-réparation avec timer global"
✅ NOUVEAU: "Deux timers indépendants: diagnostic ET repair, configurables par type"
```

---

## ✅ Conclusion

**Ce qui fonctionne PARFAITEMENT:**
1. ✅ Les timers diagnostic et repair sont **séparés** et **indépendants**
2. ✅ Chaque type d'intervention peut avoir des temps **différents**
3. ✅ Les configs sont stockées en DB et récupérées correctement
4. ✅ Les transitions démarrent les bons timers au bon moment
5. ✅ Le timer repair RESET à 0 (ne continue pas du diagnostic)

**Ce qui crée confusion:**
1. ⚠️ Champs "pool" mal nommés (legacy concept)
2. ⚠️ PoolProgressModal utilise "pool total" au lieu des timers par phase
3. ⚠️ Modals 50%/90% s'ouvrent selon temps global, pas deadlines séparées

**Action immédiate recommandée:**
→ **Option A**: Supprimer PoolProgressModal (seulement garder overdue critical)
→ OU **Option B**: Renommer + utiliser timers par phase

**Ta décision?**

---

**Généré le:** 2025-11-19
**Par:** Memex AI Assistant
**Fichiers analysés:**
- `db/schema.ts` (intervention_type table)
- `lib/services/intervention-state-machine.ts` (context + transitions)
- `lib/services/intervention-config.ts` (config retrieval)
- `lib/hooks/usePoolTimer.ts` (timer calculations)
- `components/modals/PoolProgressModal.tsx` (modal UI)
