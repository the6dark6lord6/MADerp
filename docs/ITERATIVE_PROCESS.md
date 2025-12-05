# Processus Itératif Diagnostic-Réparation

## 🔄 Concept: La Vraie Mécanique = Essai-Erreur

### Le Mythe du Processus Linéaire

**❌ Ce qu'on voit dans les systèmes traditionnels**:
```
Diagnostic (30min) → Réparation (60min) → Fini
```

**✅ Ce qui se passe vraiment sur le terrain**:
```
Hypothèse 1: "Alternateur"
  → Diagnostic 10min → Test 20min → Échec ❌

Hypothèse 2: "Courroie"  
  → Diagnostic 5min → Test 15min → Échec ❌

Hypothèse 3: "Régulateur"
  → Diagnostic 10min → Remplace 30min → SUCCÈS ✅

Total: 90min (10+20+5+15+10+30)
```

C'est **itératif**, pas linéaire!

---

## ⏱️ Horloge d'Échecs: Pool de Temps Partagé

### Concept Clé

Au lieu de séparer "temps diagnostic" et "temps réparation", on a un **POOL DE TEMPS TOTAL** que le tech utilise comme il veut.

**Exemple**: Réparation moteur
- ❌ Ancien: 60min diagnostic + 180min réparation (séparés)
- ✅ Nouveau: **240min POOL TOTAL** (utilisable librement)

Le tech peut:
- 10min diagnostic + 40min repair + 10min diagnostic + 30min repair... = OK tant que total ≤ 240min
- 50min diagnostic + 190min repair = OK
- 5min diagnostic + 230min repair + 5min diagnostic = OK

**Ce qui compte**: Ne pas dépasser le **TOTAL du pool**.

### Comme Horloge d'Échecs

```
Pool: 90min total

Tech démarre avec 90min disponibles
├─ Hypothèse 1: 30min utilisées → Reste 60min
├─ Hypothèse 2: 20min utilisées → Reste 40min
├─ Hypothèse 3: 40min utilisées → Reste 0min
└─ Pool épuisé! Besoin escalade.
```

---

## 🎮 Interface Tech: Actions Disponibles

### Pendant le Pool Diagnostic-Réparation

Le tech a **deux modes** entre lesquels il peut switcher librement:

### Mode DIAGNOSTIC

```
┌─────────────────────────────────────┐
│ 🔍 MODE: DIAGNOSTIC                 │
│                                     │
│ ⏱️ Pool: 45min / 90min utilisées   │
│                                     │
│ Hypothèse actuelle (#3):           │
│ ┌─────────────────────────────┐   │
│ │ "Problème régulateur        │   │
│ │  de tension"                │   │
│ └─────────────────────────────┘   │
│                                     │
│ Actions:                           │
│ 📹 [Vidéo hypothèse]               │
│ 📸 [Photos diagnostic]             │
│ 🔧 [Tester cette solution]         │ ← Passe en REPAIR
│ 💡 [Autre hypothèse]               │ ← Nouvelle itération
│ ☎️ [Appeler aviseur]               │ ← Conseils
│                                     │
│ Historique:                        │
│ ✗ Hyp 1: Alternateur (30min)      │
│ ✗ Hyp 2: Courroie (20min)         │
│ • Hyp 3: En cours... (15min)      │
└─────────────────────────────────────┘
```

**Actions possibles**:
1. **Vidéo hypothèse** - Enregistrer 30-90s expliquant le raisonnement
2. **Photos diagnostic** - Capturer le problème suspecté
3. **Tester cette solution** - Passe en mode REPAIR pour appliquer
4. **Autre hypothèse** - Abandonne cette piste, nouvelle itération DIAGNOSTIC
5. **Appeler aviseur** - Conseils techniques si bloqué

### Mode RÉPARATION

```
┌─────────────────────────────────────┐
│ 🔧 MODE: RÉPARATION                 │
│                                     │
│ ⏱️ Pool: 68min / 90min utilisées   │
│                                     │
│ Test en cours (#3):                │
│ "Remplacement régulateur           │
│  de tension"                       │
│                                     │
│ Actions:                           │
│ ✅ [Solution fonctionne!]          │ ← Termine pool
│ 🔍 [Pas réglé - diagnostiquer]     │ ← Retour DIAGNOSTIC
│ 📸 [Photos réparation]             │
│ 🚨 [Problème imprévu]              │ ← Escalade
│ ☎️ [Appeler aviseur]               │ ← Conseils
│                                     │
│ Historique:                        │
│ ✗ Hyp 1: Alternateur (30min)      │
│ ✗ Hyp 2: Courroie (20min)         │
│ • Hyp 3: Test en cours... (38min) │
└─────────────────────────────────────┘
```

**Actions possibles**:
1. **Solution fonctionne!** - Termine le pool, passe Phase 4 (finalisation)
2. **Pas réglé - diagnostiquer** - Retour mode DIAGNOSTIC, nouvelle hypothèse
3. **Photos réparation** - Documenter le travail en cours
4. **Problème imprévu** - Ouvre flow d'escalade
5. **Appeler aviseur** - Conseils techniques

---

## 📊 Tracking des Itérations

### Table: `diagnostic_repair_iteration`

Chaque cycle hypothèse-test = 1 ligne:

```typescript
{
  id: "iter_001",
  incidentId: "inc_1234",
  techId: "jean_t",
  iterationNumber: 1,
  
  // Hypothèse
  hypothesis: "Alternateur défectueux",
  hypothesisVideoUrl: "video_001.mp4",
  hypothesisPhotoUrls: ["photo_001.jpg", "photo_002.jpg"],
  
  // Mode
  mode: "repair", // diagnostic ou repair
  
  // Test
  testDescription: "Remplacement alternateur OEM #12345",
  testOutcome: "failed", // success, failed, in_progress
  testNotes: "Problème persiste après remplacement",
  
  // Temps
  startTime: "2025-11-10 14:20:00",
  endTime: "2025-11-10 14:50:00",
  durationMinutes: 30,
}
```

### Vue Timeline Intervention

```
Intervention #1234 - Alternateur défectueux
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Phase 1: Arrivée & Doc ✅ (18min)
├─ 14:00 Arrivée détectée
├─ 14:05 Photos VIN/Odo soumises
└─ 14:18 Phase 1 complétée

Pool Diagnostic-Réparation (90min) ⏳
├─ 14:20 [Itération 1] DIAGNOSTIC
│   Hypothèse: "Alternateur défectueux"
│   Vidéo diagnostic soumise
│   Durée: 10min
│
├─ 14:30 [Itération 1] RÉPARATION
│   Action: Remplacement alternateur
│   Photos: Alternateur retiré
│   Durée: 20min
│   Résultat: ❌ ÉCHEC (problème persiste)
│
├─ 14:50 [Itération 2] DIAGNOSTIC
│   Hypothèse: "Courroie usée causant glissement"
│   Photos courroie soumises
│   Durée: 5min
│
├─ 14:55 [Itération 2] RÉPARATION
│   Action: Remplacement courroie
│   Durée: 15min
│   Résultat: ❌ ÉCHEC (problème persiste)
│
├─ 15:10 [Itération 3] DIAGNOSTIC
│   Hypothèse: "Régulateur de tension défaillant"
│   Vidéo diagnostic 2 soumise
│   Durée: 10min
│
└─ 15:20 [Itération 3] RÉPARATION
    Action: Remplacement régulateur
    Durée: 30min
    Résultat: ✅ SUCCÈS (véhicule fonctionne!)

Total pool utilisé: 90min / 90min

Phase 4: Finalisation ✅ (8min)
├─ 15:50 Photos après soumises
├─ 15:56 Rapport soumis
└─ 15:58 Départ détecté

TOTAL INTERVENTION: 3h58 (18min + 90min + 8min)
```

---

## ⏰ Prompts Contextuels dans le Pool

### À 50% du Pool (Mi-Parcours)

```
┌─────────────────────────────────────┐
│ 📊 Mi-parcours Pool Temps           │
│                                     │
│ Temps utilisé: 45min / 90min       │
│ Itérations: 2 tentées              │
│ Mode actuel: RÉPARATION            │
│                                     │
│ Comment ça avance?                  │
│                                     │
│ 😊 [Sur la bonne piste]            │
│ 😐 [Plusieurs essais sans succès]  │
│ 😟 [Vraiment bloqué]               │
│ 🆘 [Besoin conseils aviseur]       │
└─────────────────────────────────────┘
```

### À 90% du Pool (Avertissement)

```
┌─────────────────────────────────────┐
│ ⚠️ Temps Pool Presque Écoulé        │
│                                     │
│ Temps restant: 9min / 90min        │
│ Itérations: 3 tentées              │
│ Mode actuel: RÉPARATION            │
│                                     │
│ Allez-vous terminer?                │
│                                     │
│ ✅ [Oui, solution trouve!]         │
│ ⏱️ [Non, besoin prolongation]      │
│ ☎️ [Appeler répartiteur]           │
└─────────────────────────────────────┘
```

### À 100% du Pool (Escalade Obligatoire)

```
┌─────────────────────────────────────┐
│ 🚨 TEMPS POOL ÉCOULÉ                │
│                                     │
│ 90min utilisées / 90min allouées   │
│ Itérations: 3 tentées              │
│ Toutes ont échoué                  │
│                                     │
│ ⏸️ HORLOGE SUSPENDUE               │
│                                     │
│ Actions obligatoires:              │
│                                     │
│ ☎️ [Appeler aviseur technique]     │
│    Conseils pour débloquer         │
│                                     │
│ ☎️ [Appeler répartiteur]           │
│    Négocier prolongation client    │
│                                     │
│ 📹 [Vidéo dash cam justification]  │
│    Problème plus complexe que prévu│
└─────────────────────────────────────┘
```

---

## 📞 Flows d'Escalade

### 1. Appel Aviseur Technique

**Quand**: Tech techniquement bloqué, besoin conseils

**Processus**:
```
1. Tech clique "Appeler aviseur"
2. Horloge SUSPENDUE
3. Système compile toutes les itérations:
   - Hypothèses testées
   - Vidéos diagnostic
   - Photos prises
   - Durées de chaque test
4. Package envoyé à l'aviseur
5. Aviseur appelle tech ou envoie message
6. Suggère nouvelle piste OU accorde bonus temps
7. Horloge REPREND

Note: Temps appel = compté dans overhead,  
pas dans pool tech
```

**Résultats possibles**:
- ✅ Nouvelle piste suggérée → Tech continue avec temps restant
- ⏱️ Bonus +30min accordé → Pool étendu
- 🔄 Escalade au répartiteur → Négociation client nécessaire

### 2. Appel Répartiteur

**Quand**: Besoin prolongation client (payante)

**Processus**:
```
1. Tech clique "Appeler répartiteur"
2. Horloge SUSPENDUE
3. Système compile:
   - Temps original: 90min
   - Temps utilisé: 90min
   - Itérations: 3 échecs
   - Vidéos + photos disponibles
4. Répartiteur contacte CLIENT:
   - "Problème plus complexe que prévu"
   - Montre vidéos diagnostic (preuve)
   - "3 tests effectués, besoin +60min"
   - "Coût additionnel: $X"
5. Client décide:
   - OUI → +60min accordées, facturation ajustée
   - NON → Intervention suspendue, tech doit partir

6. Horloge REPREND ou ARRÊT définitif
```

### 3. Problème Imprévu Découvert

**Quand**: Diagnostic révèle problème additionnel

**Processus**:
```
1. Tech clique "Problème imprévu"
2. Horloge continue (pour l'instant)
3. Modal:
   ┌─────────────────────────────┐
   │ Problème additionnel:       │
   │ [Description courte]        │
   │                             │
   │ 📹 Enregistrer vidéo dash cam│
   │ Montrez le problème         │
   │                             │
   │ Impact temps estimé:        │
   │ ○ +30min                    │
   │ ● +60min                    │
   │ ○ +120min                   │
   │                             │
   │ [Soumettre au répartiteur] │
   └─────────────────────────────┘

4. Répartiteur notifié immédiatement
5. Répartiteur contacte client
6. Nouvelle soumission créée si approuvée
7. Ou tech termine intervention partielle
```

---

## 💡 Exemple Complet: Moteur Qui Ne Démarre Pas

### Scenario Réel

**Type**: Réparation moteur  
**Pool**: 240min (4h)  
**Résultat**: 5 itérations, succès à la 5ème

```
14:00 - Phase 1: Arrivée & Doc (18min) ✅
14:18 - Pool démarre avec 240min disponibles

=== Itération 1: Batterie ===
14:18 [DIAGNOSTIC] "Batterie faible"
  - Vidéo: Voltmètre montre 11.2V
  - Durée: 5min
  - Reste: 235min

14:23 [RÉPARATION] Jumpstart + charge
  - Durée: 15min
  - Test: Moteur démarre mais cale
  - Résultat: ❌ ÉCHEC
  - Reste: 220min

=== Itération 2: Alternateur ===
14:38 [DIAGNOSTIC] "Alternateur ne charge pas"
  - Vidéo: Ampèremètre montre 0A
  - Photos: Alternateur
  - Durée: 10min
  - Reste: 210min

14:48 [RÉPARATION] Remplace alternateur
  - Durée: 45min
  - Test: Charge OK mais moteur cale encore
  - Résultat: ❌ ÉCHEC  
  - Reste: 165min

=== Prompt 50% pool ===
15:33 "Mi-parcours: 75min / 240min"
  Tech répond: "😐 Plusieurs essais"

=== Itération 3: Filtre à essence ===
15:35 [DIAGNOSTIC] "Filtre essence bouché?"
  - Photos: Filtre sale
  - Durée: 10min
  - Reste: 155min

15:45 [RÉPARATION] Remplace filtre
  - Durée: 20min
  - Test: Moteur démarre mieux mais tourne rough
  - Résultat: ❌ ÉCHEC partiel
  - Reste: 135min

=== Appel aviseur (tech bloqué) ===
16:05 Tech: "☎️ Appeler aviseur"
  Horloge SUSPENDUE
  
  Aviseur regarde vidéos:
  "As-tu vérifié injecteurs? Moteur tourne rough = possiblement injecteur"
  
  Bonus: +30min accordé (problème complexe)
  Horloge REPREND avec 165min disponibles

=== Itération 4: Injecteurs ===
16:15 [DIAGNOSTIC] "Injecteurs encrassés"
  - Vidéo: Test résistance injecteurs
  - Photos: Injecteurs retirés
  - Durée: 25min
  - Reste: 140min

16:40 [RÉPARATION] Nettoyage injecteurs
  - Durée: 60min
  - Test: Moteur tourne smooth mais perd puissance
  - Résultat: ❌ ÉCHEC partiel
  - Reste: 80min

=== Prompt 90% pool ===
17:40 "Temps restant: 15min / 165min"
  Tech: "⏱️ Besoin prolongation"

=== Appel répartiteur ===
17:42 Répartiteur → Client:
  "4 tests effectués, proche de la solution
   Besoin +60min pour compléter
   Coût: +$150"
  
  Client: "OK, allez-y"
  
  Pool étendu: +60min
  Reste: 75min

=== Itération 5: Capteur MAF ===
17:45 [DIAGNOSTIC] "Capteur MAF défectueux?"
  - Vidéo: Test voltage capteur = erratique
  - Durée: 15min
  - Reste: 60min

18:00 [RÉPARATION] Remplace capteur MAF
  - Durée: 30min
  - Test: MOTEUR FONCTIONNE PARFAITEMENT!
  - Résultat: ✅ SUCCÈS
  - Reste: 30min

18:30 - Phase 4: Finalisation (10min) ✅
18:40 - Départ

TOTAL: 4h40
Pool utilisé: 195min / 225min (240 + 30 - 45 rest)
Itérations: 5
Appels: 2 (aviseur + répartiteur)
```

---

## 🎨 Configuration Base de Données

### interventionType

```typescript
{
  name: "Réparation moteur",
  
  arrivalDocMinutes: 15,
  diagnosticRepairPoolMinutes: 240, // 4h pool partagé
  finalizationMinutes: 10,
  
  requireDiagnosticVideo: true, // Au moins une vidéo
}
```

### diagnosticRepairIteration (nouvelles données)

Chaque cycle = 1 entrée:
```typescript
{
  iterationNumber: 1,
  hypothesis: "Batterie faible",
  mode: "diagnostic",
  testOutcome: "failed",
  durationMinutes: 20,
}
```

---

## ✅ Avantages du Système Itératif

### Pour le Tech

✅ **Réaliste** - Reflète vraimment comment on travaille  
✅ **Flexible** - Pas de "diagnostic fini, maintenant répare"  
✅ **Apprenant** - Chaque échec documente, aide prochaine fois  
✅ **Support** - Peut appeler aviseur sans pénalité

### Pour le Client

✅ **Transparence** - Voit toutes les tentatives  
✅ **Justification** - Comprend pourquoi ça prend du temps  
✅ **Preuve visuelle** - Vidéos de chaque hypothèse  
✅ **Décisions éclairées** - Peut approuver prolongation en connaissance

### Pour l'Aviseur Technique

✅ **Visibilité complète** - Voit toutes les itérations  
✅ **Vidéos disponibles** - Peut analyser raisonnement tech  
✅ **Coaching efficace** - Suggère piste basée sur tentatives  
✅ **Base de connaissances** - Patterns d'échecs documentés

### Pour le Management

✅ **Audit trail complet** - Chaque hypothèse-test tracké  
✅ **Patterns identifiables** - Quelles hypothèses fonctionnent  
✅ **Formation techs** - Base de cas réels  
✅ **Justification client** - Preuve du travail itératif

---

## 🚫 Anti-Patterns Évités

❌ **Diagnostic séparé rigide** → Pool flexible partagé  
❌ **"Diagnostic terminé, maintenant répare"** → Mode fluide itératif  
❌ **Pénaliser les échecs** → Chaque tentative documentée et acceptée  
❌ **Tech seul face au problème** → Support aviseur intégré  
❌ **Temps rigide par phase** → Temps total flexible

---

**Prochaine étape**: Implémenter state machine avec modes DIAGNOSTIC ↔ REPAIR et tracking itérations.

**Priorité**: CRITIQUE - C'est le cœur du système qui différencie MAD Services de tous les autres.
