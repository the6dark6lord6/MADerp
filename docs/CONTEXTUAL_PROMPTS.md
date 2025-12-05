# Prompts Contextuels - Spécification Technique

## 🎯 Principe Fondamental

**Just-in-Time Prompting**: Demander CE qui est nécessaire QUAND c'est physiquement possible, PAS avant ni après.

**Anti-pattern**: Checklist arbitraire à n'importe quel moment  
**Pattern correct**: Fenêtre contextuelle au moment précis où l'action est possible

---

## 📍 Triggers de Prompts

### 1. ARRIVÉE (Geofence Entry)

**Trigger**: GPS détecte entrée dans zone intervention (rayon 250m)

**Timing**: Immédiat dès détection

**Prompt Modal**:
```
┌─────────────────────────────────────┐
│ 📍 Arrivé sur site!                 │
│                                     │
│ Avant de commencer la réparation:  │
│                                     │
│ 📸 Photo du problème (AVANT)       │
│ [Prendre photo]                    │
│                                     │
│ 📝 Confirmer nature du problème:   │
│ [Alternateur défectueux      ▼]    │
│                                     │
│ ❌ [Plus tard]  ✅ [Capturer]       │
└─────────────────────────────────────┘
```

**Comportement**:
- Modal **non-bloquant** - peut cliquer "Plus tard" si situation urgente
- Si "Plus tard": Rappel après 5 minutes
- Si départ sans soumettre: Alerte manager automatique
- Si soumis: Timer réparation démarre automatiquement

**Raison temporelle**: Photo AVANT = impossible à reprendre après réparation  
**Raison géographique**: Photo sur site = impossible à refaire 500km plus loin

---

### 2. TERMINÉ (Tech déclenche)

**Trigger**: Tech clique bouton "Travail Terminé"

**Timing**: Immédiat au clic

**Prompt Modal**:
```
┌─────────────────────────────────────┐
│ 🔧 Travail terminé?                 │
│                                     │
│ Pour fermer l'intervention:         │
│                                     │
│ 📸 Photo du résultat (APRÈS)       │
│ [Prendre photo]                    │
│                                     │
│ 📝 Rapport de l'intervention:      │
│ ┌─────────────────────────────┐   │
│ │ Décrivez le travail effectué│   │
│ │ en français courant...      │   │
│ │                             │   │
│ └─────────────────────────────┘   │
│                                     │
│ ❌ [Annuler]  ✅ [Terminer]         │
└─────────────────────────────────────┘
```

**Comportement**:
- Modal **légèrement bloquant** - doit soumettre OU annuler explicitement
- Si "Annuler": Retour au travail, peut re-déclencher plus tard
- Si "Terminer" sans photo/rapport: Validation "Êtes-vous sûr?"
- Si tout soumis: Incident passe à "completed", facturation déclenchée

**Raison temporelle**: Photo APRÈS = doit être après réparation, pas avant  
**Raison géographique**: Photo sur site = impossible à refaire ailleurs

---

### 3. DÉPART (Geofence Exit)

**Trigger**: GPS détecte sortie de zone intervention (rayon 250m)

**Timing**: Immédiat dès détection

**Scenario A - Tout soumis**:
```
┌─────────────────────────────────────┐
│ ✅ Intervention complétée!          │
│                                     │
│ Merci pour votre excellent travail │
│                                     │
│ 💰 Facturation en cours...         │
│                                     │
│ [OK]                               │
└─────────────────────────────────────┘
```

**Scenario B - Manque photo/rapport**:
```
┌─────────────────────────────────────┐
│ ⚠️ Attention!                       │
│                                     │
│ Vous quittez le site mais il       │
│ manque:                            │
│ • Photo après réparation           │
│ • Rapport d'intervention           │
│                                     │
│ Impossible de refaire 500km plus   │
│ loin. Voulez-vous vraiment partir? │
│                                     │
│ [Retourner soumettre] [Quitter]    │
└─────────────────────────────────────┘
```

**Comportement**:
- Si "Retourner": Annule le départ, modal de soumission
- Si "Quitter": 
  - Incident marqué "incomplete"
  - Alerte manager automatique
  - Facturation bloquée (révision manuelle requise)
  - Notification tech: "Intervention incomplète, contactez dispatch"

**Raison géographique**: DERNIÈRE CHANCE avant impossibilité physique de retour

---

### 4. TEMPS DÉPASSÉ (Timer)

**Trigger**: Temps standard dépassé de 90% (avertissement précoce)

**Timing**: À 90% du temps alloué

**Prompt Modal (non-intrusif)**:
```
┌─────────────────────────────────────┐
│ ⏰ Temps prévu: 10 min restantes    │
│                                     │
│ Pensez-vous terminer à temps?      │
│                                     │
│ ✅ [Oui, presque fini]              │
│ ⏱️ [Non, besoin +30min]            │
│ 🚨 [Problème majeur]               │
└─────────────────────────────────────┘
```

**Comportement**:
- "Oui": Rien, continue normalement
- "Non +30min": Extend timer, client notifié, manager notifié
- "Problème majeur": Ouvre flow d'escalade (dash cam justification)

**À 100% du temps**: Même prompt mais plus insistant

**À 110% du temps**: Auto-unpunch + escalade manager obligatoire

---

## 🎨 Design Principles pour Prompts

### 1. Contextuel = Non-Arbitraire
- Jamais demander quelque chose qui pourrait être fait plus tard
- Toujours expliquer POURQUOI maintenant ("impossible à reprendre plus tard")
- Toujours lier au contexte (temps OU espace)

### 2. Progressif = Non-Bloquant (sauf critique)
**Non-bloquant** (peut reporter):
- Prompt arrivée (situation urgente possible)
- Prompt 90% temps (juste un heads-up)

**Légèrement bloquant** (doit répondre):
- Prompt "Terminé" (décision explicite requise)
- Prompt départ avec manques (dernière chance)

**Très bloquant** (impossible de continuer):
- Aucun! On ne bloque JAMAIS complètement

### 3. Informatif = Transparent
Chaque prompt explique:
- Pourquoi maintenant
- Conséquences si ignoré
- Prochaine étape si soumis

**Exemple**:
```
"Photo AVANT nécessaire maintenant"
Pourquoi: Impossible à reprendre après réparation
Si ignoré: Alerte manager, facturation bloquée
Si soumis: Timer démarre, intervention progresse
```

### 4. Respectueux = Assume Compétence
**Ton**: Informatif, pas condescendant
- ❌ "VOUS DEVEZ prendre une photo maintenant"
- ✅ "Photo du problème avant de commencer?"

**Langage**: Suggestions, pas ordres
- ❌ "Il est OBLIGATOIRE de..."
- ✅ "Avant de partir, assurez-vous d'avoir..."

---

## 📊 Flow Complet avec Tous les Prompts

```
ASSIGNATION
    ↓
DÉPLACEMENT (GPS tracking passif, aucun prompt)
    ↓
ARRIVÉE (geofence enter)
    ↓
┌─────────────────────────┐
│ PROMPT 1: Photo AVANT   │ ← Contextuel spatial/temporel
└─────────────────────────┘
    ↓
TRAVAIL EN COURS (aucun prompt, timer visible)
    ↓ (si dépassement 90%)
┌─────────────────────────┐
│ PROMPT 2: Temps restant │ ← Contextuel temporel
└─────────────────────────┘
    ↓
TECH CLIQUE "TERMINÉ"
    ↓
┌─────────────────────────┐
│ PROMPT 3: Photo APRÈS   │ ← Contextuel spatial/temporel
│         + Rapport       │
└─────────────────────────┘
    ↓
DÉPART (geofence exit)
    ↓
┌─────────────────────────┐
│ PROMPT 4: Validation    │ ← Contextuel spatial (dernière chance)
│    ou Alerte manques    │
└─────────────────────────┘
    ↓
INCIDENT FERMÉ
```

---

## 🚫 Anti-Patterns à Éviter

### 1. Prompts Arbitraires
**Mauvais**: 
```
"Avez-vous vérifié la pression des pneus? OUI/NON"
```
Pourquoi mauvais: Arbitraire, pas lié au contexte spatial/temporel

### 2. Blocages Inutiles
**Mauvais**:
```
"Impossible de continuer sans cocher 15 items"
```
Pourquoi mauvais: Bloque le workflow pour du gardiennage

### 3. Prompts Trop Tardifs
**Mauvais**:
```
Fin d'intervention: "Avez-vous pris une photo avant?"
```
Pourquoi mauvais: Trop tard, impossible de corriger à 500km

### 4. Prompts Trop Précoces
**Mauvais**:
```
À l'assignation: "Préparez votre rapport d'intervention"
```
Pourquoi mauvais: Trop tôt, pas encore sur site, pas de contexte

---

## ✅ Bénéfices du Système

### Pour le Mécanicien
- **Zéro oubli** - Le système rappelle au bon moment
- **Pas de retour géographique** - Tout capturé quand c'est possible
- **Pas de disputes** - Preuves horodatées, pas d'argumentation
- **Interface simple** - Juste 3-4 prompts par intervention

### Pour le Client
- **Transparence totale** - Voit la progression en temps réel
- **Preuves visuelles** - Photos avant/après garanties
- **Confiance** - Timeline claire, pas de zones grises

### Pour le Management
- **Zéro révision manuelle** - Validations automatiques
- **Audit trail complet** - Chaque événement loggé
- **Alertes automatiques** - Seulement si vraiment nécessaire
- **Facturation automatique** - Si tout soumis correctement

### Pour MAD Services (Business)
- **Réduction disputes** - 90% moins d'argumentations client
- **Rétention mécaniciens** - Système aide, ne harcèle pas
- **Scalabilité** - Automatisation maximale
- **Réputation** - Transparence = confiance = recommandations

---

## 🔧 Implémentation Technique (Phase 3)

### Stack Technique
- **Modals**: React portals avec Tailwind
- **Geofencing**: Geolocation API + Haversine distance
- **Camera**: `navigator.mediaDevices.getUserMedia()`
- **Offline**: LocalStorage queue + sync
- **Notifications**: Web Push API

### État Global (Context/Store)
```typescript
interface InterventionState {
  currentPhase: 'traveling' | 'arrived' | 'working' | 'completed';
  deliverables: {
    photoBefore: boolean;
    photoAfter: boolean;
    report: boolean;
  };
  prompts: {
    arrivalShown: boolean;
    timeWarningShown: boolean;
    completionShown: boolean;
    exitWarningShown: boolean;
  };
}
```

### Trigger Logic
```typescript
// Geofence entry detection
useEffect(() => {
  if (distanceToSite < 250 && !state.prompts.arrivalShown) {
    showPrompt('arrival');
  }
}, [currentPosition]);

// Time warning
useEffect(() => {
  const percentUsed = elapsedTime / standardTime;
  if (percentUsed >= 0.9 && !state.prompts.timeWarningShown) {
    showPrompt('timeWarning');
  }
}, [elapsedTime]);

// Exit validation
useEffect(() => {
  if (distanceToSite > 250 && !allDeliverablesSubmitted()) {
    showPrompt('exitWarning');
  }
}, [currentPosition]);
```

---

**Prochaine étape**: Implémenter ces prompts en Phase 3 (Tech Mobile Interface)

**Priorité**: CRITIQUE - C'est ce qui différencie MAD Services des systèmes traditionnels
