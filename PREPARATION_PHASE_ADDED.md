# Phase PREPARATION Ajoutée

**Date**: 2025-11-12
**Feature**: Phase de préparation (10 min) entre acceptation et départ
**Status**: ✅ Implemented

---

## Nouveau Flow (9 États)

```
1. PENDING_ACCEPTANCE (10 min) - Tech accepte/refuse
2. PREPARATION (10 min) - Tech se prépare, vérifie équipement
3. TRAVELING_TO_SITE (estimé) - Départ quand quitte geofence
4. ASSESSING (20 min) - Prise en charge
5. DIAGNOSING (configurable) - Diagnostic
6. REPAIRING (configurable) - Réparation
7. FINALIZING (15 min) - Photos + rapport
8. TRAVELING_TO_BASE (estimé) - Retour
9. COMPLETED - Terminé
```

---

## Phase PREPARATION

### Timer
- **Durée**: 10 minutes
- **Démarre**: Tech clique "Accepter"
- **Se termine**: Tech quitte geofence point de service

### Livrables
- Vérification équipement (ReadinessCheckModal)
- Préparation véhicule
- Review intervention details

### Transitions
**IN**: `ACCEPT` (from PENDING_ACCEPTANCE)
**OUT**: `START_TRAVEL_TO_SITE` (when exits geofence)

### Context
```typescript
preparationStartTime: Date  // Démarre à l'acceptation
preparationDeadline: Date   // +10 minutes
```

---

## Flow Détaillé

### 1. Acceptation → Préparation

```
État: PENDING_ACCEPTANCE
↓ Tech clique "Accepter"
Transition: ACCEPT
↓
État: PREPARATION
preparationStartTime: now
preparationDeadline: now + 10 min
Timer: 0/10 min [0%]
↓
ReadinessCheckModal s'ouvre:
"As-tu tout ce qu'il te faut?"
[ ] J'ai tout ✅
[ ] Manque équipement ❌
```

### 2. Préparation → Départ

```
État: PREPARATION
Timer: 3/10 min [30%]
↓ Tech quitte geofence point de service (détection auto)
Transition: START_TRAVEL_TO_SITE
↓
État: TRAVELING_TO_SITE
travelForthStartTime: now
travelForthDeadline: now + estimé + tolérance
Timer: 0/45 min [0%] (nouveau timer)
```

---

## Breadcrumb Update

**Avant (8 phases)**:
```
[●] Acceptation → [ ] Déplacement → [ ] Prise en charge → ...
```

**Après (9 phases)**:
```
[●] Acceptation → [ ] Préparation → [ ] Déplacement → [ ] Prise en charge → ...
```

**Mobile**:
```
Avant: 1/8 Acceptation
Après: 1/9 Acceptation
```

---

## Modals Associés

### PENDING_ACCEPTANCE
- **AcceptanceModal** - "Accepter" ou "Refuser"

### PREPARATION
- **ReadinessCheckModal** - "J'ai tout" ou "Manque équipement"
- Doit être complété avant de partir
- Si manque équipement → Modal demande équipement

### Geofence Exit Detection
- Détecte quand tech quitte point de service
- Vérifie si ReadinessCheck complété
- Si non complété → Warning
- Transition automatique START_TRAVEL_TO_SITE

---

## Testing

### Test Acceptance → Preparation

**Steps**:
1. État: PENDING_ACCEPTANCE
2. Click "Accepter" in modal
3. **Verify**:
   - État devient: PREPARATION
   - Breadcrumb: [✓] Acceptation → [●] Préparation
   - Timer: Switches to "0/10 min Préparation"
   - ReadinessCheckModal opens

### Test Preparation → Travel

**Steps** (will need geofence simulation):
1. État: PREPARATION
2. Timer: 5/10 min
3. Simulate geofence exit
4. **Verify**:
   - État devient: TRAVELING_TO_SITE
   - Breadcrumb: [✓] Preparation → [●] Déplacement
   - Timer: Switches to travel timer

---

## Files Modified

- ✅ `lib/services/intervention-state-machine.ts` - Added PREPARATION state
- ✅ `lib/utils/phase-helpers.ts` - Added PREPARATION labels
- ✅ `components/intervention/InterventionBreadcrumb.tsx` - Added to phases list

---

## ✅ Status: Complete

Phase PREPARATION ajoutée:
- ✅ State machine updated (9 états)
- ✅ Context fields added
- ✅ Transitions updated
- ✅ Helpers updated
- ✅ Breadcrumb updated

**Test**: Click "Accepter" - should go to PREPARATION, not TRAVELING! ✅
