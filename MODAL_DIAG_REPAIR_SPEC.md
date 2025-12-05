# 🎯 Modals Diagnostic & Réparation - Flow Simplifié

## 💡 Concept Corrigé

### ❌ Ce Que J'avais Fait (Trop Complexe)

**1 modal avec**:
- Toggle mode (diagnostic/repair)
- Form hypothèse (textarea)
- Form test (textarea)
- Outcome selection
- Notes
- → Trop de champs, fatigue cognitive

### ✅ Ce Qu'il Faut Vraiment (Simple & Guidé)

**2 modals séparés, flow automatique**:

#### Modal Diagnostic
```
┌──────────────────────────────────┐
│ 🔍 Diagnostic - Hypothèse        │
│                                  │
│ Problème actuel:                │
│ "Véhicule ne démarre plus"      │
│                                  │
│ 📹 Vidéo Hypothèse (30-90s)     │
│ Explique ton raisonnement:      │
│                                  │
│ [📹 Enregistrer Vidéo]          │
│                                  │
│ (vidéo enregistrée)             │
│ ▶️ "Mon hypothèse: alternateur  │
│     défectueux car..."          │
│                                  │
│ [✅ Soumettre Hypothèse]        │
└──────────────────────────────────┘
```

**Seule action**: Enregistrer vidéo explicative

**Submit**: → Ferme modal → Ouvre modal Réparation AUTO

#### Modal Réparation
```
┌──────────────────────────────────┐
│ 🔧 Réparation                    │
│                                  │
│ Hypothèse testée:               │
│ "Alternateur défectueux"        │
│                                  │
│ 📹 Vidéo Réparation (30-90s)    │
│ Explique ce que tu fais:        │
│                                  │
│ [📹 Enregistrer Vidéo]          │
│                                  │
│ (vidéo enregistrée)             │
│ ▶️ "Je remplace l'alternateur   │
│     OEM #67890..."              │
│                                  │
│ [✅ Soumettre Réparation]       │
│                                  │
│ ───────────────────────────────  │
│                                  │
│ Problème réglé?                 │
│ [✅ Oui] [❌ Non]                │
└──────────────────────────────────┘
```

**Actions**:
1. Enregistrer vidéo réparation
2. Submit vidéo
3. Répondre: Problème réglé?

**Si OUI**: → Photos réparation → Problème fermé
**Si NON**: → Retour Modal Diagnostic (nouveau cycle)

---

## 🔄 Flow Automatique Complet

### Problème Simple (1 cycle)

```
Arrivée sur site
    ↓
📍 MODAL ARRIVAL
    Photos VIN/Odomètre
    ↓
✅ Submit → Modal ferme
    ↓
🔍 MODAL DIAGNOSTIC (auto-open!) ✨
    "Véhicule ne démarre plus"
    📹 Vidéo: "Mon hypothèse: alternateur"
    ↓
✅ Submit vidéo → Modal ferme
    ↓
🔧 MODAL RÉPARATION (auto-open!) ✨
    "Hypothèse: Alternateur défectueux"
    📹 Vidéo: "Je remplace alternateur..."
    ↓
✅ Submit vidéo
    ↓
❓ "Problème réglé?"
    ↓
✅ OUI
    ↓
📸 Prompt: "Photos de la réparation"
    [Photos après]
    [Photos pièces remplacées]
    ↓
✅ Problème 1 fermé!
    ↓
(Si plus de problèmes) → Nouveau cycle
(Si fini) → Finalization
```

### Problème Complexe (Multiple Cycles)

```
🔍 DIAG #1: "Alternateur"
    📹 Vidéo hypothèse
    ↓
🔧 REPAIR #1
    📹 Vidéo réparation
    ❓ Réglé? → ❌ NON
    ↓
🔍 DIAG #2: "Courroie alternateur"
    📹 Vidéo nouvelle hypothèse
    ↓
🔧 REPAIR #2
    📹 Vidéo réparation courroie
    ❓ Réglé? → ✅ OUI
    ↓
📸 Photos réparation
    ↓
✅ Problème fermé!
```

### Multi-Problèmes

```
Problème 1: "Véhicule ne démarre pas"
├─ DIAG → REPAIR → NON → DIAG → REPAIR → OUI ✅
│  
Problème 2: "Freins grincent"
├─ DIAG → REPAIR → OUI ✅
│
Problème 3: "Fuite hydraulique"
├─ DIAG → REPAIR → NON → DIAG → REPAIR → OUI ✅

Tous fermés → Finalization
```

---

## 🎨 Design Modals Simplifiés

### Modal Diagnostic (Ultra-Simple)

**Contenu minimal**:
- Titre: "Diagnostic - Hypothèse"
- Info problème actuel
- **SEUL champ**: Vidéo (30-90s)
- Bouton submit

**Pas de**:
- ❌ Textarea hypothèse (dit dans vidéo!)
- ❌ Test description (dit dans vidéo!)
- ❌ Notes (dit dans vidéo!)
- ❌ Outcome selection (pas encore fait!)

**Tout est dans la vidéo = Simple!** 🎯

### Modal Réparation (Simple++)

**Contenu minimal**:
- Titre: "Réparation"
- Rappel hypothèse testée
- **SEUL champ**: Vidéo (30-90s)
- Bouton submit vidéo
- **Question**: "Problème réglé?" O/N

**Pas de**:
- ❌ Form complexe
- ❌ Multiple fields
- ❌ Notes séparées

**Tout dans vidéo + question simple = Super simple!** 🎯

---

## 🎯 Avantages de Ce Design

### Réduction Fatigue Cognitive

**Avant (complexe)**:
- 6-7 champs à remplir
- Décisions multiples
- Contexte mental lourd

**Après (simple)**:
- 1 action: Vidéo
- 1 question: Réglé?
- Flow guidé automatiquement

### Clarté du Raisonnement

**Vidéo > Texte**:
- Montre ET explique
- Capture nuances
- Preuve visuelle
- Plus rapide (parler vs écrire)

### Protection Juridique

**Timeline vidéo horodatée**:
- Raisonnement professionnel clair
- Impossible de contester après
- Base de connaissances visuelle

### Gestion Multi-Problèmes

**Chaque problème = Séquence DIAG-REPAIR**:
- Organisé automatiquement
- Timeline claire
- Isolé (pas mélangé)

---

## 🗄️ Base de Données

### Structure Modifiée

**Table: diagnostic_repair_cycle** (nouveau nom)
```sql
id
incident_id
problem_number (1, 2, 3...) -- Quel problème
problem_description -- "Véhicule ne démarre pas"
cycle_number (1, 2, 3...) -- Tentative pour CE problème
diagnostic_video_url
repair_video_url
is_resolved (boolean)
photos_after_repair (JSON) -- Si résolu
created_at
updated_at
```

**Exemple data**:
```javascript
// Problème 1 - Démarrage
{ problem_number: 1, cycle_number: 1, 
  diagnostic_video: "url1", repair_video: "url2", 
  is_resolved: false }

{ problem_number: 1, cycle_number: 2, 
  diagnostic_video: "url3", repair_video: "url4", 
  is_resolved: true } // ✅

// Problème 2 - Freins  
{ problem_number: 2, cycle_number: 1,
  diagnostic_video: "url5", repair_video: "url6",
  is_resolved: true } // ✅

// Problème 3 - Fuite
{ problem_number: 3, cycle_number: 1,
  diagnostic_video: "url7", repair_video: "url8",
  is_resolved: true } // ✅
```

---

## 🔄 Flow State Machine Modifié

### États

**Actuellement**:
```
POOL_ACTIVE (mode: diagnostic/repair)
```

**Devrait être**:
```
DIAGNOSTIC (attend vidéo hypothèse)
REPAIR (attend vidéo réparation + question)
```

### Transitions

```
ARRIVE → START_DIAGNOSTIC (auto)
    ↓
DIAGNOSTIC
    (tech enregistre vidéo)
    ↓
SUBMIT_DIAGNOSTIC_VIDEO
    ↓
REPAIR (auto)
    (tech enregistre vidéo)
    ↓
SUBMIT_REPAIR_VIDEO
    ↓
ASK_RESOLVED
    ↓
IF YES:
    PROMPT_REPAIR_PHOTOS
    ↓
    PROBLEM_CLOSED
    ↓
    (autre problème?) → START_DIAGNOSTIC
    (fini?) → FINALIZATION

IF NO:
    START_DIAGNOSTIC (nouveau cycle)
```

---

## 📋 Implementation Plan

### 1. Créer DiagnosticModal (Simple)

```typescript
interface DiagnosticModalProps {
  problemNumber: number;
  cycleNumber: number;
  problemDescription: string;
  onVideoSubmit: (videoUrl: string) => Promise<void>;
}

// Content:
- Titre: "Diagnostic - Problème #X (Tentative #Y)"
- Description problème
- Video recorder (30-90s)
- Submit button (actif quand vidéo uploaded)
```

### 2. Créer RepairModal (Simple++)

```typescript
interface RepairModalProps {
  problemNumber: number;
  cycleNumber: number;
  hypothesis: string; // From diagnostic video
  onVideoSubmit: (videoUrl: string) => Promise<void>;
  onResolvedAnswer: (resolved: boolean) => Promise<void>;
}

// Content:
- Titre: "Réparation - Problème #X"
- Rappel hypothèse
- Video recorder (30-90s)
- Submit vidéo
- Question: "Problème réglé?" O/N
- If OUI → Prompt photos
- If NON → Return diagnostic
```

### 3. Auto-Open Logic

**Après ARRIVE**:
```typescript
useEffect(() => {
  if (state === 'ARRIVED') {
    // Auto-open diagnostic for problem #1
    openModal('diagnostic', {
      problemNumber: 1,
      cycleNumber: 1,
      problemDescription: incident.problemDescription,
    });
  }
}, [state]);
```

**Après Submit Diagnostic Video**:
```typescript
// Auto-open repair
openModal('repair', {
  problemNumber: currentProblem,
  cycleNumber: currentCycle,
  hypothesis: extractedFromVideo,
});
```

**Après Repair Question "NON"**:
```typescript
// Auto-open diagnostic (new cycle)
openModal('diagnostic', {
  problemNumber: currentProblem,
  cycleNumber: currentCycle + 1,
  problemDescription: incident.problemDescription,
});
```

### 4. Multi-Problem Management

**Context state**:
```typescript
{
  problems: [
    {
      number: 1,
      description: "Véhicule ne démarre pas",
      cycles: [
        { diagnostic_video: "url1", repair_video: "url2", resolved: false },
        { diagnostic_video: "url3", repair_video: "url4", resolved: true }
      ],
      status: 'resolved'
    },
    {
      number: 2,
      description: "Freins grincent",
      cycles: [
        { diagnostic_video: "url5", repair_video: "url6", resolved: true }
      ],
      status: 'resolved'
    }
  ],
  currentProblem: 2, // Working on problem #2
  currentCycle: 1,
  allProblemsResolved: true
}
```

---

## 🎯 Pourquoi C'est Meilleur

### Simplicité

**Chaque modal = 1 action**:
- Diagnostic → Enregistrer vidéo
- Réparation → Enregistrer vidéo + O/N

**Pas de décisions complexes**:
- Pas de mode à choisir
- Pas de outcome à sélectionner
- Pas de textarea à remplir

**Flow automatique**:
- Modal suivant s'ouvre seul
- Tech suit le guide
- Impossible de se perdre

### Réduction Fatigue

**Moins de clics**:
- Avant: 5-6 clics par iteration
- Après: 2 clics (vidéo + submit)

**Moins de pensée**:
- Avant: "Quel mode? Quel outcome? Quoi écrire?"
- Après: "Explique dans vidéo, c'est tout"

**Focus sur expertise**:
- Tech se concentre sur diagnostic/réparation
- Pas sur remplir formulaires

### Timeline Claire

**Séquence évidente**:
```
🔍 Diag #1 (vidéo 45s)
🔧 Repair #1 (vidéo 1min) → NON
🔍 Diag #2 (vidéo 30s)
🔧 Repair #2 (vidéo 1min) → OUI ✅
```

**Vs complexe**:
```
Iteration #1 - Diagnostic - Failed (texte, notes, outcome...)
Iteration #2 - Diagnostic - Success (texte, notes, outcome...)
Iteration #3 - Repair - In Progress (texte, notes...)
```

---

## 📊 Timeline Affichage

### Vue Simplifiée

```
Problème #1: Véhicule ne démarre pas
├─ 🔍 Cycle 1: Hypothèse alternateur → 🔧 Réparation → ❌ Non réglé
├─ 🔍 Cycle 2: Hypothèse courroie → 🔧 Réparation → ✅ Réglé!
│  └─ 📸 Photos: [3 photos réparation]
│
Problème #2: Freins grincent
├─ 🔍 Cycle 1: Hypothèse plaquettes → 🔧 Réparation → ✅ Réglé!
│  └─ 📸 Photos: [2 photos réparation]
│
Problème #3: Fuite hydraulique
├─ 🔍 Cycle 1: Hypothèse joint → 🔧 Réparation → ✅ Réglé!
   └─ 📸 Photos: [4 photos réparation]

Tous les problèmes réglés! → Finalisation
```

---

## 🎬 User Experience

### Tech Perspective

**Avant (complexe)**:
```
1. Ouvre modal
2. Choisit mode
3. Écrit hypothèse
4. Écrit test
5. Choisit outcome
6. Écrit notes?
7. Submit
→ 7 actions, beaucoup à penser
```

**Après (simple)**:
```
1. Modal s'ouvre (auto)
2. Enregistre vidéo (30s parlant)
3. Submit
→ 2 actions, parle naturellement
```

**Énorme différence!**

### Manager/Client Perspective

**Vidéo = Meilleure Preuve**:
- Voit le raisonnement
- Entend le ton professionnel
- Comprend le contexte
- Aucune ambiguïté

---

## 🔧 Implementation Nécessaire

### Remplacer IterationModal Par 2 Modals

**À créer**:
1. `DiagnosticModal.tsx` (simple)
2. `RepairModal.tsx` (simple + question)

**À retirer**:
- `IterationModal.tsx` (trop complexe)

### Modifier State Machine

**Nouveaux états**:
```
DIAGNOSTIC_ACTIVE
REPAIR_ACTIVE
AWAITING_RESOLUTION_ANSWER
```

**Nouvelles transitions**:
```
START_DIAGNOSTIC
SUBMIT_DIAGNOSTIC_VIDEO
START_REPAIR (auto)
SUBMIT_REPAIR_VIDEO
ANSWER_RESOLVED (payload: boolean)
```

### Nouveau Schema DB

**Table: problem_diagnosis_repair_cycle**:
```
id
incident_id
problem_number
problem_description
cycle_number
diagnostic_video_url
diagnostic_timestamp
repair_video_url
repair_timestamp
is_resolved
photos_after_repair (JSON)
```

---

## 💡 Concept Multi-Problèmes

### Identification Problèmes

**Au début intervention**:
```
┌────────────────────────────────┐
│ 📋 Problèmes Identifiés        │
│                                │
│ 1. Véhicule ne démarre pas    │
│ 2. Freins grincent            │
│ 3. Fuite hydraulique visible  │
│                                │
│ [Commencer Diagnostics]        │
└────────────────────────────────┘
```

**Ou identification progressive**:
```
Problème 1 résolu
    ↓
"Autre problème à régler?"
[✅ Oui - Décrire] [❌ Non - Terminer]
    ↓
Si OUI: Nouveau cycle DIAG-REPAIR
```

### Dashboard Problèmes

**Pendant intervention**:
```
Problème #1: ✅ Réglé (2 cycles)
Problème #2: 🔧 En cours (cycle 1, repair)
Problème #3: ⏳ Pas encore commencé
```

---

## 🎯 Durée Implementation

### Phase 1: Modals (2h)
- DiagnosticModal component (1h)
- RepairModal component (1h)
- Video recorder placeholder

### Phase 2: Flow (2h)
- Auto-open logic
- Transitions
- Multi-problem tracking

### Phase 3: DB (1h)
- New schema
- Migration
- API endpoints

**Total**: 5 heures → Flow simplifié complet!

---

## ✅ Prochaine Action

**Tu veux que je**:

**A. Implémente les 2 nouveaux modals simples?** (2h)
- DiagnosticModal (vidéo hypothèse)
- RepairModal (vidéo repair + question O/N)

**B. Documente plus en détail d'abord?**

**C. Autre?**

**Ce design est vraiment meilleur!** 🎯
