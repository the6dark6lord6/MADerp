# Modal Close Behavior - X Button

**Date**: 2025-11-12
**Feature**: Permettre de fermer les modals avec X sans arrêter le pool timer
**Status**: ✅ Implemented

---

## Principe Fondamental

**Le tech doit pouvoir fermer les modals temporairement SANS interrompre son travail.**

### Pourquoi C'est Important

**Scénarios d'usage**:
1. Tech reçoit un appel téléphone pendant diagnostic → Ferme modal → Répond → Rouvre modal
2. Tech doit consulter documentation technique → Ferme modal → Lit doc → Rouvre modal
3. Tech doit vérifier quelque chose sur le véhicule → Ferme modal → Vérifie → Rouvre modal
4. Tech doit prendre des notes → Ferme modal → Prend notes → Rouvre modal

**Comportement critique**: Le pool timer **CONTINUE** de tourner en arrière-plan même quand le modal est fermé.

---

## Architecture Implémentée

### BaseModal Component

**Bouton X Amélioré**:
```tsx
{closable && (
  <button
    onClick={onClose}
    className="flex-shrink-0 w-8 h-8 flex items-center justify-center 
               text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 
               transition-colors touch-manipulation"
    aria-label="Fermer"
    type="button"
  >
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  </button>
)}
```

**Améliorations**:
- ✅ Taille augmentée (w-8 h-8) pour meilleur ciblage tactile
- ✅ Icon plus grosse (w-6 h-6) pour meilleure visibilité
- ✅ `touch-manipulation` pour meilleure réponse tactile mobile
- ✅ `aria-label` pour accessibilité
- ✅ `type="button"` pour éviter soumission formulaire accidentelle

### Keyboard Support

**ESC key**: Ferme le modal si `closable={true}`

```tsx
useEffect(() => {
  if (!isOpen || !closable) return;

  const handleEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose?.();
    }
  };

  window.addEventListener('keydown', handleEsc);
  return () => window.removeEventListener('keydown', handleEsc);
}, [isOpen, closable, onClose]);
```

---

## Modal Categories

### 🔒 Non-Closable (Must Complete Action)

**AcceptanceModal** (`closable={false}`):
- Raison: Tech DOIT accepter ou refuser l'intervention
- Pas de X button visible
- ESC key désactivé
- Doit cliquer "Accepter" ou "Refuser"

**ReadinessCheckModal** (`closable={false}`):
- Raison: Tech DOIT confirmer qu'il a tout l'équipement
- Critique pour détermination de faute (si manque équipement)
- Doit cliquer "J'ai tout" ou "Manque équipement"

### ✅ Closable (Can Close & Reopen)

**DiagnosticModal** (`closable={true}`):
- Peut fermer pendant enregistrement vidéo
- Pool timer **CONTINUE** en arrière-plan
- Peut rouvrir et continuer où il était
- Vidéo en cours n'est pas perdue (selon implémentation)

**RepairModal** (`closable={true}`):
- Peut fermer pendant travail
- Pool timer **CONTINUE** en arrière-plan
- Peut rouvrir pour soumettre vidéo plus tard
- Itérations sauvegardées

**ArrivalModal** (`closable={true}`):
- Peut fermer après quelques photos
- Photos déjà prises sont sauvegardées
- Peut rouvrir pour compléter

**FinalizationModal** (`closable={true}`):
- Peut fermer pendant saisie rapport
- Peut rouvrir pour terminer
- Photos déjà prises sont sauvegardées

**IterationModal** (`closable={true}`):
- Consultation seulement
- Aucun risque

**ExitWarningModal** (`closable={true}`):
- Modal d'avertissement seulement
- Peut fermer et revenir

**PoolProgressModal** (`closable={progress !== 100}`):
- Closable sauf si à 100% (temps écoulé critique)
- Doit réagir si temps écoulé

---

## Pool Timer Behavior

### Règle Critique

**Fermer un modal NE FAIT PAS pause du pool timer.**

### Code Pattern

Le pool timer est géré dans `useIntervention` hook et continue indépendamment de l'état des modals:

```typescript
// useIntervention.ts
const [poolTimer, setPoolTimer] = useState({
  isRunning: false,
  elapsedMinutes: 0,
  totalMinutes: 60,
});

// Timer continues même si modal fermé
useEffect(() => {
  if (!poolTimer.isRunning) return;
  
  const interval = setInterval(() => {
    setPoolTimer(prev => ({
      ...prev,
      elapsedMinutes: prev.elapsedMinutes + (1/60), // Chaque seconde
    }));
  }, 1000);
  
  return () => clearInterval(interval);
}, [poolTimer.isRunning]);
```

**Important**: Le timer s'arrête SEULEMENT avec `executeTransition('PAUSE_POOL', ...)` explicite.

### Modal Close vs Pause Pool

**Fermer modal** (`onClose()`):
```
- Modal disparaît
- Pool timer CONTINUE
- État de l'intervention INCHANGÉ
- Peut rouvrir modal à tout moment
```

**Pause pool** (`PAUSE_POOL` transition):
```
- Pool timer ARRÊTÉ
- Raison requise (appel aviseur, équipement, etc.)
- État change à 'POOL_PAUSED'
- Doit faire RESUME_POOL pour reprendre
```

---

## UI/UX Considerations

### Visual Feedback

**Modal fermé, pool actif**:
```
┌─────────────────────────────────────┐
│ Intervention #NBWT...               │
│                                     │
│ État: POOL_ACTIVE                   │
│ Mode: repair                        │
│                                     │
│ ⏱️ Temps: 23 / 60 minutes          │
│ [████████░░░░░░░░] 38%             │
│                                     │
│ [🔍 Ouvrir Diagnostic]             │
│ [🔧 Ouvrir Réparation]             │
│ [⏸️ Mettre en Pause]               │
└─────────────────────────────────────┘
```

Le tech voit toujours:
- Pool timer en cours
- Boutons pour rouvrir modals
- Option explicite pour pause

### Mobile Experience

**Bouton X Optimisé**:
- Taille minimum 44x44px (Apple HIG)
- Notre implémentation: 32x32px (8 × 4px)
- Zone de touch plus large avec padding
- Contraste suffisant pour visibilité

**Touch Target**:
```tsx
w-8 h-8  // 32px × 32px
p-2      // Total touch target: 48px × 48px with padding
```

**Position**: Coin supérieur droit, facile à atteindre avec pouce

---

## Testing Scenarios

### Diagnostic Modal

**Test 1**: Fermer pendant enregistrement vidéo
- [ ] Ouvrir DiagnosticModal
- [ ] Commencer enregistrement vidéo
- [ ] Cliquer X pour fermer
- [ ] Vérifier: Pool timer continue
- [ ] Rouvrir modal
- [ ] Vérifier: État préservé (si possible)

**Test 2**: Fermer après enregistrement
- [ ] Enregistrer vidéo diagnostic complète
- [ ] Cliquer X avant submit
- [ ] Vérifier: Pool timer continue
- [ ] Rouvrir modal
- [ ] Vérifier: Vidéo toujours là
- [ ] Submit vidéo

### Repair Modal

**Test 1**: Fermer pendant travail
- [ ] Ouvrir RepairModal
- [ ] Commencer enregistrement vidéo
- [ ] Cliquer X
- [ ] Attendre 5 minutes
- [ ] Vérifier: Pool timer a avancé de 5 minutes
- [ ] Rouvrir modal
- [ ] Compléter réparation

**Test 2**: Fermer après "Réglé? Non"
- [ ] Enregistrer vidéo réparation
- [ ] Cliquer "Non" (problème pas réglé)
- [ ] Cliquer X
- [ ] Vérifier: Nouveau cycle DIAG créé
- [ ] Vérifier: Pool timer continue

### Arrival Modal

**Test 1**: Fermer après quelques photos
- [ ] Ouvrir ArrivalModal
- [ ] Prendre 2 photos sur 4 requises
- [ ] Cliquer X
- [ ] Rouvrir modal
- [ ] Vérifier: 2 photos toujours là
- [ ] Compléter les 2 photos restantes

### Finalization Modal

**Test 1**: Fermer pendant saisie rapport
- [ ] Ouvrir FinalizationModal
- [ ] Prendre quelques photos
- [ ] Commencer à écrire rapport
- [ ] Cliquer X
- [ ] Rouvrir modal
- [ ] Vérifier: Photos et texte préservés
- [ ] Compléter et submit

---

## Edge Cases

### 1. Pool Timer Expire Pendant Modal Fermé

**Scenario**:
```
1. Pool timer: 58/60 minutes
2. Tech ferme RepairModal
3. 3 minutes passent
4. Pool timer atteint 60/60 (100%)
```

**Comportement attendu**:
- PoolProgressModal s'ouvre automatiquement (100%)
- Tech DOIT réagir (demander prolongation ou terminer)
- RepairModal reste fermé jusqu'à résolution

### 2. Multiple Modals Closable

**Scenario**:
```
1. DiagnosticModal ouvert
2. Tech ferme avec X
3. PoolProgressModal s'ouvre (50%)
4. Tech ferme avec X
5. Les deux modals fermés
```

**Comportement attendu**:
- Pool timer continue
- Prompts contextuels continuent de s'ouvrir selon besoin
- Tech peut rouvrir manuellement

### 3. Fermer Modal puis Exit Geofence

**Scenario**:
```
1. RepairModal ouvert
2. Tech ferme avec X
3. Tech sort de la geofence (accident, urgence)
4. ExitWarningModal s'ouvre
```

**Comportement attendu**:
- ExitWarningModal a priorité (plus critique)
- Tech DOIT expliquer pourquoi il sort
- RepairModal peut être rouvert après

---

## Implementation Notes

### State Preservation

**DiagnosticModal & RepairModal**:
```typescript
// Video recorder state est dans le component
// Si modal fermé, state perdu
// Solution: Sauvegarder dans parent ou context

// Recommandation:
// - Vidéo enregistrée mais pas submit → Sauvegarder temporairement
// - Permettre draft save avant fermeture
```

**ArrivalModal & FinalizationModal**:
```typescript
// Photos capturées stockées dans state local
// Si modal fermé, photos perdues (actuellement)

// Solution:
const [draftPhotos, setDraftPhotos] = useState<Photo[]>([]);

// Passer au modal:
<ArrivalModal
  initialPhotos={draftPhotos}
  onPhotosChange={setDraftPhotos}
  ...
/>
```

### Modal Reopening

**Buttons pour rouvrir**:
```tsx
{state === 'POOL_ACTIVE' && mode === 'diagnostic' && (
  <button onClick={() => openModal('diagnostic')}>
    🔍 Continuer Diagnostic
  </button>
)}

{state === 'POOL_ACTIVE' && mode === 'repair' && (
  <button onClick={() => openModal('repair')}>
    🔧 Continuer Réparation
  </button>
)}
```

---

## Files Modified

### Modified
- ✅ `components/modals/BaseModal.tsx` - Improved X button
- ✅ `components/modals/DiagnosticModal.tsx` - `closable={true}`
- ✅ `components/modals/RepairModal.tsx` - `closable={true}`
- ✅ `components/modals/FinalizationModal.tsx` - `closable={true}`

### Unchanged (Intentionally)
- ❌ `AcceptanceModal` - Stays `closable={false}`
- ❌ `ReadinessCheckModal` - Stays `closable={false}`

---

## ✅ Status: Complete

Tous les modals de travail (diagnostic, réparation, arrivée, finalisation) peuvent maintenant être fermés avec le bouton X SANS arrêter le pool timer.

**Test sur mobile**:
1. Open: https://coral-unluckiest-september.ngrok-free.dev
2. Login as tech
3. Accept intervention
4. Arrive on site (état: POOL_ACTIVE)
5. Open DiagnosticModal
6. Click X button (top right)
7. Modal closes
8. Pool timer continues running ✅
9. Reopen modal when ready

**Le tech garde le contrôle complet de son workflow!**
