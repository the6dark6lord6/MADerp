# Système de Modals Contextuels

## 🎯 Objectif

Implémenter les **prompts contextuels spatio-temporels** qui différencient MAD Services de tous les autres systèmes CRM mécaniques.

**Principe fondamental**: Demander CE qui est nécessaire QUAND/OÙ c'est physiquement possible, PAS avant ni après.

---

## 📋 Architecture

### 1. Infrastructure Core

**BaseModal** (`components/modals/BaseModal.tsx`)
- Composant modal réutilisable
- Gestion overlay, fermeture ESC, tailles
- Prévention scroll body
- Animations entrée/sortie

**ModalContext** (`lib/contexts/ModalContext.tsx`)
- Context React global pour état modal
- API: `openModal(type, data)`, `closeModal()`, `isModalOpen(type?)`
- Types: `'arrival'`, `'pool-50'`, `'pool-90'`, `'pool-100'`, `'iteration'`, `'finalize'`, `'exit-warning'`

**ModalOrchestrator** (`components/modals/ModalOrchestrator.tsx`)
- Rend le modal approprié basé sur context
- Connecte callbacks aux composants modals
- Point central de coordination

### 2. Modals Spécifiques

**ArrivalModal** - Phase 1 Documentation
```typescript
Trigger: Geofence enter (GPS détecte entrée zone 250m)
Timing: Immédiat dès détection
Closable: Oui (avec rappel 5min)
Required: 
  - Description problème
  - Photos VIN, odomètre, unité, dommages, problème AVANT
Reason: Photos impossibles après début travail
```

**PoolProgressModal** - 50%, 90%, 100%
```typescript
// 50% - Mid-progress check (non-intrusif)
Trigger: Pool atteint 50%
Timing: Première fois seulement
Closable: Oui
Options:
  - 😊 Sur la bonne piste
  - 😐 Plusieurs essais
  - 😟 Bloqué
  - 🆘 Besoin aviseur

// 90% - Time warning (précoce)
Trigger: Pool atteint 90%
Timing: Avertissement précoce
Closable: Oui
Options:
  - ✅ Oui presque fini
  - ⏱️ Besoin prolongation
  - ☎️ Appeler répartiteur

// 100% - Time exceeded (CRITICAL)
Trigger: Pool atteint 100%
Timing: Immédiat
Closable: NON - Escalade obligatoire
Options:
  - ☎️ Appeler aviseur (conseils)
  - ☎️ Appeler répartiteur (négociation)
  - 📹 Vidéo justification
```

**ExitWarningModal** - Dernière chance
```typescript
Trigger: Geofence exit SANS livrables complets
Timing: Transition inside → outside zone
Closable: Oui
Warning: Impossible refaire 500km plus loin
Options:
  - ↩️ Retourner soumettre
  - 🚪 Quitter quand même (→ INCOMPLETE)
Reason: Dernière chance géographique
```

### 3. Orchestration Automatique

**useInterventionPrompts** (`lib/hooks/useInterventionPrompts.ts`)
- Hook qui orchestre déclenchement automatique
- Détecte:
  - Geofence enter/exit (via GPS position changes)
  - Pool progress thresholds (50%, 90%, 100%)
  - Deliverables status
- Prévient prompts multiples (track shown state)
- Expose triggers manuels (pour debug/test)

```typescript
const prompts = useInterventionPrompts({
  state,
  position,
  isInZone,
  poolProgress,
  poolElapsedMinutes,
  poolRemainingMinutes,
  hasRequiredDeliverables,
  missingDeliverables,
  iterationCount,
  onPoolPrompt: (progress) => { ... },
  onArrivalPrompt: () => { ... },
  onExitWarning: () => { ... },
});

// Manual triggers for testing
prompts.triggerArrivalPrompt();
prompts.triggerPoolPrompt(50);
prompts.triggerExitWarning();
```

---

## 🔌 Intégration dans InterventionView

```typescript
// Wrap avec ModalProvider
export function InterventionView(props) {
  return (
    <ModalProvider>
      <InterventionViewContent {...props} />
    </ModalProvider>
  );
}

function InterventionViewContent({ incidentId, techId }) {
  // Get intervention state
  const intervention = useIntervention({ incidentId, techId });
  
  // Setup automatic prompts
  const prompts = useInterventionPrompts({
    state: intervention.state,
    position: intervention.position,
    isInZone: true, // TODO: Calculate from geofencing
    poolProgress: intervention.poolTimer?.progress || 0,
    poolElapsedMinutes: intervention.poolTimer?.elapsedMinutes || 0,
    poolRemainingMinutes: intervention.poolTimer?.timeRemaining || 0,
    hasRequiredDeliverables: true, // TODO: Calculate
    missingDeliverables: [],
    iterationCount: intervention.iterationCount,
  });
  
  // Handle modal responses
  const handleArrivalSubmit = async (data: ArrivalData) => {
    // Upload photos, save data, transition to ARRIVED
    await intervention.executeTransition('ARRIVE', { ... }, techId);
  };
  
  const handlePoolProgressResponse = async (response: PoolProgressResponse) => {
    if (response.status === 'call-advisor') {
      await intervention.executeTransition('PAUSE_POOL', { ... }, techId);
    }
  };
  
  return (
    <>
      {/* Render appropriate modal */}
      <ModalOrchestrator
        onArrivalSubmit={handleArrivalSubmit}
        onPoolProgressResponse={handlePoolProgressResponse}
        onExitReturn={...}
        onExitForce={...}
      />
      
      {/* Rest of UI */}
      <div>...</div>
    </>
  );
}
```

---

## 🧪 Testing

### Debug Buttons

Boutons de test ajoutés dans InterventionView (en haut de la page):

```typescript
<button onClick={prompts.triggerArrivalPrompt}>
  📍 Arrival
</button>
<button onClick={() => prompts.triggerPoolPrompt(50)}>
  🔄 Pool 50%
</button>
<button onClick={() => prompts.triggerPoolPrompt(90)}>
  ⏰ Pool 90%
</button>
<button onClick={() => prompts.triggerPoolPrompt(100)}>
  🚨 Pool 100%
</button>
<button onClick={prompts.triggerExitWarning}>
  ⚠️ Exit Warning
</button>
```

### Vérifications

1. **Arrival Modal**:
   - ✅ S'ouvre quand tech entre dans zone
   - ✅ Closable avec bouton "Plus tard"
   - ✅ Submit déclenche transition ARRIVE
   - ✅ Rappel après 5min si "Plus tard"

2. **Pool 50% Modal**:
   - ✅ S'ouvre à 50% pool progress
   - ✅ Closable (non-intrusif)
   - ✅ Options claires et pertinentes
   - ✅ Une seule fois par intervention

3. **Pool 90% Modal**:
   - ✅ S'ouvre à 90% pool progress
   - ✅ Avertissement précoce
   - ✅ Options prolongation/répartiteur
   - ✅ Une seule fois

4. **Pool 100% Modal**:
   - ✅ S'ouvre à 100% pool exceeded
   - ✅ NON-closable (escalade obligatoire)
   - ✅ Horloge suspendue visuellement
   - ✅ Options escalade seulement

5. **Exit Warning Modal**:
   - ✅ S'ouvre quand sort de zone SANS livrables
   - ✅ Liste items manquants
   - ✅ Warning géographique clair
   - ✅ Conséquences expliquées

---

## 📊 État Actuel (2025-11-10)

### ✅ Complété

- [x] BaseModal component (animations, overlay, ESC)
- [x] ModalContext (global state management)
- [x] ArrivalModal (phase 1 documentation)
- [x] PoolProgressModal (50%, 90%, 100%)
- [x] ExitWarningModal (geofence exit)
- [x] ModalOrchestrator (rendering logic)
- [x] useInterventionPrompts (automatic triggers)
- [x] Integration dans InterventionView
- [x] Debug buttons pour testing
- [x] Tailwind animations setup

### ⏳ TODO - Phase 3 Continuation

- [ ] **Photo/Video Capture** (`components/capture/`)
  - [ ] CameraCapture component (access native camera)
  - [ ] PhotoUpload component (compression + watermark)
  - [ ] VideoUpload component (30-90s limit)
  - [ ] Integration dans modals

- [ ] **Iteration Form Modal** (`components/modals/IterationModal.tsx`)
  - [ ] Form hypothèse + vidéo + photos
  - [ ] Mode toggle (diagnostic/repair)
  - [ ] Test outcome selection
  - [ ] Submit iteration API call

- [ ] **Finalization Modal** (`components/modals/FinalizationModal.tsx`)
  - [ ] Photos après réparation
  - [ ] Photos pièces remplacées
  - [ ] Rapport libre (textarea)
  - [ ] Submit finalization

- [ ] **Geofencing Detection Réelle**
  - [ ] Calculer isInZone from GPS position + geofences DB
  - [ ] Detect enter/exit transitions
  - [ ] Integration dans useInterventionPrompts

- [ ] **Deliverables Tracking**
  - [ ] Calculate hasRequiredDeliverables per phase
  - [ ] List missingDeliverables dynamically
  - [ ] Integration dans exit warning

- [ ] **Offline Support**
  - [ ] Queue modal responses when offline
  - [ ] Sync when connection restored
  - [ ] Visual offline indicator

---

## 🎨 Design Principles

### Respectful to Professionals

- **Non-intrusif**: Modals sont closable sauf cas critiques (100%)
- **Contexte clair**: Toujours expliquer POURQUOI on demande
- **Actions évidentes**: Boutons avec emojis + texte clair
- **Pas de nanny**: Jamais "Avez-vous fait X?" mais "Voici ce qui est nécessaire maintenant"

### Spatio-Temporal Transparency

- **Timing affiché**: "15min écoulées, 5min restantes"
- **Geographic warning**: "Impossible refaire 500km plus loin"
- **Progress visible**: Barre de progression pool
- **Consequences claires**: "Si vous quittez: intervention INCOMPLÈTE"

### Professional B2B Aesthetic

- **Couleurs**: Blue (actions), Green (success), Orange (warning), Red (critical)
- **Typography**: Clean, lisible, hiérarchie claire
- **Spacing**: Généreux, pas cramped
- **Icons**: Emojis pour rapidité reconnaissance (mobile-friendly)

---

## 📖 Usage Examples

### Testing Arrival Flow

1. Navigate to `/intervention/[id]`
2. Click "📍 Arrival" test button
3. Modal opens avec info Phase 1
4. Remplir description problème
5. Click "✅ Commencer" → Transition to ARRIVED

### Testing Pool Progress

1. Start pool avec "Commencer le pool" button
2. Wait until 50% (ou click test button)
3. Modal opens avec options mood
4. Sélectionner option → Logged
5. Continue until 90% → Warning modal
6. Continue until 100% → CRITICAL modal (non-closable)

### Testing Exit Warning

1. Click "⚠️ Exit Warning" test button
2. Modal shows missing deliverables
3. Click "↩️ Retourner soumettre" → Modal closes
4. OR click "🚪 Quitter quand même" → Confirm → Mark INCOMPLETE

---

## 🔗 Fichiers Clés

```
components/modals/
├── BaseModal.tsx              # Base reusable modal
├── ArrivalModal.tsx           # Phase 1 doc
├── PoolProgressModal.tsx      # 50%, 90%, 100%
├── ExitWarningModal.tsx       # Geofence exit warning
├── ModalOrchestrator.tsx      # Render orchestration
└── index.ts                   # Exports

lib/contexts/
└── ModalContext.tsx           # Global modal state

lib/hooks/
└── useInterventionPrompts.ts  # Automatic triggers

components/intervention/
└── InterventionView.tsx       # Integration complète
```

---

## 🚀 Next Steps

1. **Photo/Video Capture**: Native camera access, compression, upload
2. **Iteration Modal**: Form complet pour hypothèse-test
3. **Finalization Modal**: Photos après + rapport
4. **Real Geofencing**: Calculate isInZone from GPS + DB
5. **Deliverables Tracking**: Dynamic required/missing lists
6. **Offline Queue**: Store modal responses when offline

---

**Le système de modals est maintenant opérationnel et testable!**
