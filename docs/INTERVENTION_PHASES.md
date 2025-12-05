# Structure par Phases - Spécification Complète

## 🎯 Vision: 4 Phases Structurées avec Temps Impartis

Chaque intervention MAD Services suit une séquence de **4 phases distinctes** avec temps impartis et livrables spécifiques. Les **prompts contextuels** apparaissent au bon moment selon la phase.

---

## 📋 Phase 1: ARRIVÉE & DOCUMENTATION INITIALE

| Trigger | Proof required | Next transition |
|---------|----------------|-----------------|
| « Soumettre et commencer diagnostic » (modal) | VIN, Odo, No unité, dommages, problème photos | `COMPLETE_ASSESSMENT` + `START_POOL` |

**⏱️ Temps imparti**: **15 minutes** (+ 5min tolérance) - **FIXE pour tous les types**

**🎯 Objectif**: Protection légale + documentation état initial

### Livrables Obligatoires

1. ✅ **Photo VIN** (Vehicle Identification Number)
2. ✅ **Photo odomètre** (kilométrage actuel)
3. ✅ **Photo numéro d'unité** (traçabilité flotte client)
4. ✅ **Photos dommages visibles à l'arrivée** (protection contre poursuites injustifiées!)
5. ✅ **Photos problème avant intervention**
6. ✅ **Confirmation verbale avec chauffeur** (nature du problème)

### Prompts Contextuels

**À l'arrivée (geofence entry)**:
```
┌─────────────────────────────────────┐
│ 📍 Arrivé sur site!                 │
│                                     │
│ Documentation initiale (15min):     │
│                                     │
│ 📸 Photo VIN [Prendre]             │
│ 📸 Photo odomètre [Prendre]        │
│ 📸 Photo # unité [Prendre]         │
│ 📸 Dommages visibles [Prendre]     │
│ 📸 Photo problème [Prendre]        │
│                                     │
│ 📝 Parler au chauffeur: [Fait ✓]  │
│                                     │
│ [Soumettre et commencer diagnostic]│
└─────────────────────────────────────┘
```

**À 15min (fin temps imparti)**:
```
┌─────────────────────────────────────┐
│ ⚠️ Documentation - 15min écoulées   │
│                                     │
│ Tolérance: +5min restantes          │
│                                     │
│ Manque:                            │
│ • Photo VIN                        │
│ • Photo odomètre                   │
│                                     │
│ [Compléter maintenant]             │
└─────────────────────────────────────┘
```

**À 20min (limite absolue dépassée)**:
```
┌─────────────────────────────────────┐
│ 🚨 Temps documentation dépassé      │
│                                     │
│ Documentation incomplète:           │
│ • Photo VIN manquante ❌           │
│                                     │
│ Impossible de continuer sans       │
│ protection légale complète.        │
│                                     │
│ [Soumettre photos] [Escalade mgr]  │
└─────────────────────────────────────┘
```

### Rationale

**Protection légale**: 
- VIN/Odo/Unité = identification véhicule incontestable
- Dommages visibles = preuve état à l'arrivée (pas notre responsabilité!)
- Photos avant = preuve du problème initial

**Pourquoi temps fixe**: Documentation initiale ne varie pas selon le type de réparation.

---

## 🔍 Phase 2: DIAGNOSTIC INITIAL

**⏱️ Temps imparti**: **VARIABLE selon type** (5min à 60min)

| Type Intervention | Temps Diagnostic | Vidéo Requise? |
|-------------------|------------------|----------------|
| Pneu | 10min | Oui |
| Jumpstart | 5min | Non (trop simple) |
| Freins | 20min | Oui |
| Électrique | 30min | Oui |
| Moteur | 60min | Oui |
| Transmission | 45min | Oui |
| Hydraulique | 25min | Oui |
| Inspection | 60min | Oui |
| Refroidissement | 20min | Oui |
| Suspension | 30min | Oui |

### Livrables Obligatoires

1. ✅ **Photos des bris spécifiques** (zoom, angles multiples)
2. ✅ **VIDÉO explicatif du diagnostic** (sauf jumpstart)
   - "Voici le problème..."
   - "Je vais faire X parce que Y..."
   - "Pièces nécessaires: A, B, C"
   - Durée: 30-90 secondes

### Prompts Contextuels

**À 50% du temps diagnostic**:
```
┌─────────────────────────────────────┐
│ 🔍 Diagnostic - Mi-parcours         │
│                                     │
│ Comment se déroule le diagnostic?   │
│                                     │
│ 😊 [Tout va bien]                  │
│ 😐 [Un peu complexe]               │
│ 😟 [Plus compliqué que prévu]      │
│ 🚨 [Problème majeur découvert]     │
│                                     │
│ Commentaire (optionnel):           │
│ [                              ]   │
└─────────────────────────────────────┘
```

**À 90% du temps diagnostic**:
```
┌─────────────────────────────────────┐
│ ⏰ Diagnostic - Finalisation        │
│                                     │
│ Temps restant: 3 minutes            │
│                                     │
│ Diagnostic terminé?                │
│                                     │
│ ✅ [Oui, prêt à réparer]           │
│ ⏱️ [Non, besoin +15min]            │
│ 📹 [Problème inattendu - vidéo]    │
└─────────────────────────────────────┘
```

**Au clic "Commencer réparation"**:
```
┌─────────────────────────────────────┐
│ 🔍 Diagnostic complété?             │
│                                     │
│ Avant de commencer réparation:      │
│                                     │
│ 📸 Photos bris [3 soumises ✓]     │
│ 📹 Vidéo diagnostic [Enregistrer]  │
│                                     │
│ [Soumettre et réparer] ✅          │
└─────────────────────────────────────┘
```

### Rationale

**Vidéo diagnostic = CRITIQUE**:
- Justification technique du plan d'action
- Preuve du raisonnement professionnel
- Protection si client conteste facturation
- "Pourquoi on fait quoi, expliqué en français"

**Pourquoi temps variable**: Diagnostiquer un pneu ≠ diagnostiquer un moteur.

---

## 🔧 Phase 3: RÉPARATION

**⏱️ Temps imparti**: **VARIABLE selon type** (15min à 180min)

| Type Intervention | Temps Réparation |
|-------------------|------------------|
| Pneu | 30min |
| Jumpstart | 15min |
| Freins | 90min |
| Électrique | 60min |
| Moteur | 180min |
| Transmission | 120min |
| Hydraulique | 75min |
| Inspection | 0min (diagnostic = inspection) |
| Refroidissement | 60min |
| Suspension | 90min |

### Livrables Obligatoires

**Aucun pendant la réparation** - le mécano travaille!

Livrables viennent en Phase 4 (après réparation).

### Prompts Contextuels

**À 50% du temps réparation** (évaluation mi-parcours):
```
┌─────────────────────────────────────┐
│ 🔧 Réparation - Mi-parcours         │
│                                     │
│ Comment ça avance?                  │
│                                     │
│ 😊 [Dans les temps]                │
│ 😐 [Un peu serré]                  │
│ 😟 [Vais probablement dépasser]    │
│ 🚨 [Problème majeur rencontré]     │
│                                     │
│ Commentaire (optionnel):           │
│ ┌─────────────────────────────┐   │
│ │                             │   │
│ └─────────────────────────────┘   │
│                                     │
│ [Soumettre évaluation]             │
└─────────────────────────────────────┘
```

**À 90% du temps réparation**:
```
┌─────────────────────────────────────┐
│ ⏰ Réparation - Bientôt terminé?    │
│                                     │
│ Temps restant: 6 minutes            │
│                                     │
│ Allez-vous terminer à temps?       │
│                                     │
│ ✅ [Oui, presque fini]             │
│ ⏱️ [Non, besoin +30min]            │
│ 📹 [Problème - vidéo justif]       │
└─────────────────────────────────────┘
```

**À 100% du temps imparti**:
```
┌─────────────────────────────────────┐
│ 🚨 Temps de réparation écoulé       │
│                                     │
│ Options:                           │
│                                     │
│ ✅ [Terminé maintenant!]           │
│ ⏱️ [Prolonger +30min]              │
│    (approval client + manager)     │
│ 📹 [Vidéo justification]           │
│    (dash cam - problème imprévu)   │
└─────────────────────────────────────┘
```

### Rationale

**Prompts non-intrusifs**: Évaluation mi-parcours = heads-up précoce, pas harcèlement.

**Escalade graduée**: 50% → 90% → 100% = temps de réaction suffisant.

---

## ✅ Phase 4: FINALISATION

**⏱️ Temps imparti**: **10 minutes** - **FIXE pour tous les types**

**🎯 Objectif**: Documentation post-réparation + rapport client

### Livrables Obligatoires

1. ✅ **Photos après réparation** (résultat final)
2. ✅ **Photos pièces remplacées** (preuve matérielle)
3. ✅ **Rapport d'intervention** (description libre en français)

### Prompts Contextuels

**Au clic "Travail Terminé"**:
```
┌─────────────────────────────────────┐
│ ✅ Travail terminé?                 │
│                                     │
│ Documentation finale:               │
│                                     │
│ 📸 Photos après réparation         │
│ [Prendre photos]                   │
│                                     │
│ 📸 Photos pièces remplacées        │
│ [Prendre photos]                   │
│                                     │
│ 📝 Rapport d'intervention:         │
│ ┌─────────────────────────────┐   │
│ │ "Remplacé alternateur +     │   │
│ │  courroie. Testé OK.        │   │
│ │  Recommandations: RAS"      │   │
│ └─────────────────────────────┘   │
│                                     │
│ [Soumettre et terminer] ✅         │
└─────────────────────────────────────┘
```

**Si départ sans finalisation complète** (geofence exit):
```
┌─────────────────────────────────────┐
│ ⚠️ Attention!                       │
│                                     │
│ Vous quittez le site mais il       │
│ manque:                            │
│ • Photos après réparation ❌       │
│ • Rapport d'intervention ❌        │
│                                     │
│ Impossible de refaire 500km plus   │
│ loin pour reprendre des photos!    │
│                                     │
│ [Retourner compléter] [Quitter]    │
│                                     │
│ Note: Si vous quittez, incident    │
│ marqué "incomplete" + révision mgr │
└─────────────────────────────────────┘
```

### Rationale

**Dernière chance géographique**: Une fois parti, impossible de revenir pour photos.

**Temps fixe**: Prendre 3 photos + écrire rapport = ~10min max, peu importe le type.

---

## 📊 Exemple Complet: Réparation Moteur

### Timeline Avec Prompts

```
13:45 - Assignment accepté par tech Jean
14:00 - GPS détecte départ vers site

=== PHASE 1: ARRIVÉE & DOC (15min + 5min tolérance) ===

14:15 - Arrivée détectée (geofence enter)
        ┌─ PROMPT: "Documentation initiale - 15min"
14:17 - Photos VIN/Odo/Unité soumises
14:19 - Photos dommages + problème soumises
14:20 - Confirmation chauffeur
        → Phase 1 complétée (5min d'avance!) + `START_POOL` auto (pool timer démarre)

=== PHASE 2: DIAGNOSTIC (60min) ===

14:20 - Diagnostic commence
14:50 - 50% temps écoulé (30min)
        ┌─ PROMPT: "Comment se déroule le diagnostic?"
        └─ Tech répond: "😊 Tout va bien"
15:14 - 90% temps écoulé (54min)
        ┌─ PROMPT: "Diagnostic terminé?"
        └─ Tech: "✅ Oui, prêt à réparer"
15:15 - Photos bris + vidéo diagnostic soumises
        → Phase 2 complétée (5min d'avance!)

=== PHASE 3: RÉPARATION (180min) ===

15:15 - Réparation commence
16:45 - 50% temps écoulé (90min)
        ┌─ PROMPT: "Comment ça avance?"
        └─ Tech: "😐 Un peu serré"
18:00 - 90% temps écoulé (162min)
        ┌─ PROMPT: "Allez-vous terminer à temps?"
        └─ Tech: "✅ Oui, presque fini"
18:10 - Tech clique "Terminé" (5min avant limite!)
        → Phase 3 complétée

=== PHASE 4: FINALISATION (10min) ===

18:10 - Finalisation commence
        ┌─ PROMPT: "Documentation finale"
18:13 - Photos après + pièces soumises
18:15 - Rapport soumis
18:15 - Départ détecté
        → Phase 4 complétée (5min d'avance!)

TOTAL: 4h00 (15min + 55min + 175min + 5min)
```

---

## 🎨 Configuration Admin

### Par Type d'Intervention

Chaque type peut avoir des temps différents **sauf Phase 1 et 4 (fixes)**:

```typescript
{
  name: "Réparation moteur",
  
  // Phase 1 - FIXE
  arrivalDocMinutes: 15,
  arrivalDocToleranceMinutes: 5,
  
  // Phase 2 - CONFIGURABLE
  diagnosticMinutes: 60,
  requireDiagnosticVideo: true,
  
  // Phase 3 - CONFIGURABLE
  repairMinutes: 180,
  
  // Phase 4 - FIXE
  finalizationMinutes: 10
}
```

### Override Par Intervention

Lors de création d'une intervention spécifique, dispatcher peut override:

```
Type: "Réparation moteur"
Temps standard: 60min diagnostic + 180min réparation

Override pour ce cas:
Diagnostic: 90min (moteur complexe)
Réparation: 240min (pièces multiples)
```

---

## 💡 Avantages du Système

### Pour le Mécanicien

✅ **Structure claire** - Sait exactement où il en est  
✅ **Temps réalistes** - Pas de pression artificielle  
✅ **Prompts utiles** - Rappels au bon moment, pas harcèlement  
✅ **Protection légale** - Photos VIN/Odo protègent aussi le tech

### Pour le Client

✅ **Transparence totale** - Voit progression par phase  
✅ **Timeline claire** - Comprend pourquoi ça prend X temps  
✅ **Preuves visuelles** - Photos + vidéo = confiance  
✅ **Protection légale** - Dommages existants documentés

### Pour le Management

✅ **Visibilité temps réel** - Quelle phase, combien de temps restant  
✅ **Alertes contextuelles** - Seulement si dépassement ou problème  
✅ **Audit trail complet** - Timeline horodatée de tout  
✅ **Facturation automatique** - Si toutes phases complétées

---

## 🚫 Anti-Patterns Évités

❌ **Temps arbitraires identiques pour tous** → Temps variables selon complexité  
❌ **Prompts constants harcèlement** → Prompts aux moments critiques (50%, 90%)  
❌ **Blocages rigides** → Tolérances et escalations graduées  
❌ **Checklist micro-gestion** → Livrables essentiels seulement (photos + vidéo + rapport)

---

**Prochaine étape**: Implémenter state machine avec ces 4 phases en Phase 2 du projet.

**Priorité**: CRITIQUE - Structure fondamentale de toute l'application.
