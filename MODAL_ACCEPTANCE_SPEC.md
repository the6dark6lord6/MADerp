# 🎯 Modal Acceptation d'Intervention - Spécification

## 💡 Besoin Identifié

**Problème**: Il manque un modal au moment où le tech **accepte la responsabilité** d'une intervention.

**Flow actuel (manquant)**:
```
Intervention assignée → Tech voit notification → ??? → Tech part sur route
```

**Flow correct (avec acceptation)**:
```
Intervention assignée 
    ↓
Tech voit notification
    ↓
📋 MODAL ACCEPTATION (nouveau!)
    "Accepter cette intervention?"
    ↓
Tech accepte (ou refuse)
    ↓
→ Transition TRAVELING
    ↓
Tech part sur route
```

---

## 📋 Spécification Modal Acceptation

### Trigger

**Quand**: Intervention dans état `assigned` et tech ouvre l'intervention

**Condition**: `incident.status === 'assigned'` ET tech n'a pas encore accepté

**Timing**: Immédiat à l'ouverture de la page intervention

### Content

```
┌─────────────────────────────────────┐
│ 📋 Nouvelle Intervention             │
│                                     │
│ Client: Transport ABC Inc.          │
│ Problème: Alternateur défectueux   │
│ Localisation: Matagami, QC         │
│ Distance: 45 km                     │
│                                     │
│ ⏱️ Temps standard: 90 minutes       │
│ 💰 Tarif: $XXX                      │
│                                     │
│ ⚠️ En acceptant, vous prenez la    │
│    responsabilité de cette          │
│    intervention.                    │
│                                     │
│ [❌ Refuser]  [✅ Accepter]         │
└─────────────────────────────────────┘
```

### Actions

**Si Refuser**:
- Modal se ferme
- Retour à liste interventions
- Incident reste `assigned` (pour réassignation)
- Notification dispatcher

**Si Accepter**:
- Modal se ferme
- Transition: `ASSIGN` → `TRAVELING`
- GPS tracking démarre automatiquement
- Timer commence (facturation trajet)
- Notification dispatcher: "Tech en route"

### Importance

**Protection Légale**:
- Acceptation explicite de responsabilité
- Timestamp horodaté
- Audit trail clair

**UX**:
- Tech conscient de ce qu'il accepte
- Peut refuser si problème
- Info complète avant départ

---

## 🔧 Implémentation Technique

### 1. Nouveau Modal Component

**Fichier**: `components/modals/AcceptanceModal.tsx`

```typescript
interface AcceptanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident: {
    clientName: string;
    problemDescription: string;
    locationDescription: string;
    distance: number;
    standardTime: number;
    estimatedCost: number;
  };
  onAccept: () => Promise<void>;
  onRefuse: () => void;
}
```

### 2. Trigger Logic

**Dans InterventionView**:
```typescript
// Auto-open si assigned et pas encore accepté
useEffect(() => {
  if (state === 'TRAVELING' && !hasAcceptedRef.current) {
    // Incident dans état assigned mais pas de state machine encore
    openModal('acceptance');
  }
}, [state]);
```

### 3. API Transition

**Action Accept**:
```typescript
const handleAccept = async () => {
  await executeTransition('ASSIGN', {
    acceptedAt: new Date().toISOString(),
    techId: techId,
  }, techId);
  
  // GPS tracking démarre automatiquement
  // (déjà configuré dans useIntervention)
};
```

### 4. Nouvelles Données Stockées

**Dans incident_event**:
```sql
{
  event_type: 'tech_accepted',
  tech_id: 'xxx',
  timestamp: '2024-11-10T12:00:00Z',
  metadata: {
    distance: 45000, // mètres
    estimated_time: 90, // minutes
  }
}
```

---

## 🎨 Design Modal

### Variantes selon Distance

**Proche (< 50km)**:
```
✅ Distance: 45 km (30 min trajet)
```

**Loin (50-150km)**:
```
⚠️ Distance: 120 km (1h30 trajet)
```

**Très loin (> 150km)**:
```
🚨 Distance: 250 km (3h trajet)
   Confirmez que vous pouvez vous rendre
```

### Variantes selon Urgence

**Standard**:
```
⏱️ Intervention standard
   Temps alloué: 90 minutes
```

**Urgence**:
```
🚨 INTERVENTION URGENTE
   Client en panne sur autoroute
   Temps alloué: 60 minutes
```

---

## 🔄 Flow Complet avec Acceptation

```
1. Dispatcher crée intervention
   Status: 'created'

2. Dispatcher assigne à tech
   Status: 'assigned'
   
3. Tech reçoit notification
   "Nouvelle intervention assignée"

4. Tech ouvre intervention
   → Page /intervention/[id] charge

5. 📋 MODAL ACCEPTATION s'ouvre AUTO
   "Nouvelle Intervention"
   [Infos complètes]

6a. Tech refuse
    → Retour liste
    → Incident reste 'assigned'
    → Notification dispatcher

6b. Tech accepte ✅
    → executeTransition('ASSIGN')
    → State: 'TRAVELING'
    → GPS démarre
    → Modal ferme
    → Interface intervention normale

7. Tech route vers site
   GPS tracking actif
   Distance décrémente

8. Tech arrive (< 250m)
   → 📍 MODAL ARRIVAL (auto)
   "Arrivé sur site!"

... suite du flow normal
```

---

## 📊 Ajout au ModalContext

**Nouveau type**:
```typescript
type ModalType = 
  | 'acceptance'     // ← NOUVEAU
  | 'arrival'
  | 'pool-50'
  | 'pool-90'
  | 'pool-100'
  | 'iteration'
  | 'finalize'
  | 'exit-warning';
```

---

## 🎯 Priorité

**HAUTE - À faire maintenant**:
- Critical pour flow complet
- Protection légale (acceptation explicite)
- UX essentielle (info avant départ)

**Durée estimée**: 1 heure

**Après ça**: Continuer Étape 2 (Iteration Modal)

---

## 💎 Vision Future: SuperAdmin Configuration

### Interface Configuration Modals (PHASE 6+)

**Concept**: Dashboard superadmin pour gérer tous les modals

```
┌────────────────────────────────────────┐
│ 🎛️ Configuration Modals               │
├────────────────────────────────────────┤
│                                        │
│ Modals Existants:                     │
│                                        │
│ ✅ Acceptation                        │
│    Trigger: Status = 'assigned'       │
│    [Modifier] [Désactiver]            │
│                                        │
│ ✅ Arrivée                            │
│    Trigger: Enter zone 250m           │
│    [Modifier] [Désactiver]            │
│                                        │
│ ✅ Pool 50%                           │
│    Trigger: Pool progress >= 50%      │
│    [Modifier] [Désactiver]            │
│                                        │
│ [+ Ajouter Nouveau Modal]             │
└────────────────────────────────────────┘
```

### Features Configuration

**Pour chaque modal**:
- 📝 **Content**: Éditer titre, texte, champs
- ⚙️ **Trigger**: Configure conditions
- 🎨 **Style**: Couleurs, icons
- ✅ **Validation**: Champs requis
- 🔔 **Notifications**: Après submission
- 📊 **Analytics**: Track usage

**Édition Modal**:
```
┌────────────────────────────────────────┐
│ Éditer Modal: Acceptation              │
├────────────────────────────────────────┤
│                                        │
│ Titre:                                │
│ [Nouvelle Intervention            ]   │
│                                        │
│ Icon: [📋 ▼]                          │
│                                        │
│ Trigger Conditions:                   │
│ ☑ Status = 'assigned'                 │
│ ☐ Distance < X km                     │
│ ☐ Urgence = high                      │
│                                        │
│ Content Sections:                     │
│ ☑ Info client                         │
│ ☑ Info problème                       │
│ ☑ Distance/temps                      │
│ ☐ Historique client                   │
│                                        │
│ Actions:                              │
│ ☑ Accepter (primary)                  │
│ ☑ Refuser (secondary)                 │
│ ☐ Reporter (optionnel)                │
│                                        │
│ [Sauvegarder] [Annuler] [Tester]     │
└────────────────────────────────────────┘
```

### Builder No-Code

**Drag & Drop**:
- Sections (header, body, footer)
- Fields (text, select, checkbox)
- Buttons (actions)
- Conditional logic

**Template Library**:
- Templates pré-built
- Dupliquer et modifier
- Export/Import JSON

### Database Schema (Future)

```sql
modal_config:
  - id
  - type (enum)
  - title
  - icon
  - trigger_conditions (JSON)
  - content_sections (JSON)
  - actions (JSON)
  - is_active
  - created_by_user_id
  - updated_at

modal_trigger_conditions:
  - modal_id
  - condition_type (state/distance/time/etc)
  - operator (=, <, >, >=, <=)
  - value
  - logical_operator (AND/OR)

modal_analytics:
  - modal_id
  - shown_count
  - accepted_count
  - refused_count
  - avg_time_to_action
```

---

## 🗓️ Roadmap

### Phase Actuelle: MVP
- [x] Modals hardcodés (current)
- [ ] **Modal Acceptation (maintenant)** ← ON EST ICI
- [ ] Iteration Modal
- [ ] Finalization Modal

### Phase 4: Configuration Basic
- [ ] Liste modals dans dashboard
- [ ] Enable/Disable toggle
- [ ] Edit content text simple

### Phase 5: Configuration Avancée
- [ ] Trigger conditions editor
- [ ] Custom fields
- [ ] Conditional sections

### Phase 6: Builder No-Code
- [ ] Drag & drop interface
- [ ] Template library
- [ ] Visual preview
- [ ] Analytics dashboard

---

## ✅ Action Immédiate

**Créer Modal Acceptation maintenant**:

1. Component `AcceptanceModal.tsx` (30min)
2. Integration dans `InterventionView` (15min)
3. Wire transition `ASSIGN` (15min)
4. Test flow complet (15min)

**Total: 1 heure**

**Tu veux que je commence?** 🚀
