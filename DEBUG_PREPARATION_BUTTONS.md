# Debug Buttons - Phase PREPARATION

**Date**: 2025-11-12
**Feature**: Boutons debug pour tester phase PREPARATION
**Status**: ✅ Implemented

---

## Buttons Added

### 1. Debug: Logbook 📝

**Action**: Simule soumission du logbook

**Future**: Ouvrira modal Logbook avec:
- Vérification équipement (checklist)
- Configuration par véhicule (admin)
- Signature électronique
- Photo logbook

**For now**: Simple alert pour simulation

### 2. Debug: Quitter Geofence 🚪

**Action**: Simule sortie du geofence point de service

**Transition**: 
```typescript
START_TRAVEL_TO_SITE {
  estimatedMinutes: 45,
  toleranceMinutes: 15,
  distanceKm: 50
}
```

**Result**: 
- État: PREPARATION → TRAVELING_TO_SITE
- Timer: Bascule à Travel (0/60 min)
- Breadcrumb: [✓] Préparation → [●] Déplacement

**Future**: Geofence exit detection automatique

---

## Test Flow

### Complete Acceptance → Preparation → Travel

**Steps**:
```
1. État: PENDING_ACCEPTANCE
   Breadcrumb: [●] Acceptation
   Timer: X/10 min
   
2. Click "Accepter" in AcceptanceModal
   ↓
   État: PREPARATION ✅
   Breadcrumb: [✓] Acceptation → [●] Préparation
   Timer: 0/10 min Préparation
   
3. Click "Debug: Logbook" (optional)
   ↓
   Alert: "Logbook soumis"
   
4. Click "Debug: Quitter Geofence"
   ↓
   État: TRAVELING_TO_SITE ✅
   Breadcrumb: [✓] Préparation → [●] Déplacement
   Timer: 0/60 min Déplacement
```

---

## Button Visibility

**Conditional rendering**:
```tsx
{state === 'PREPARATION' && (
  <>
    <button>📝 Debug: Logbook</button>
    <button>🚪 Debug: Quitter Geofence</button>
  </>
)}
```

**Only shows when**: État = PREPARATION

**Hidden when**: Any other state

---

## Future Implementation

### Logbook Modal

**File**: `components/modals/LogbookModal.tsx` (à créer)

**Content**:
```tsx
<LogbookModal
  vehicleId={vehicleId}
  onSubmit={async (data) => {
    // Save logbook entry
    // Mark deliverable as submitted
    // Enable travel start
  }}
/>
```

**Features**:
- Checklist équipement (configurable par véhicule)
- Photo odometer start
- Photo vehicle condition
- Notes préparation
- Signature

### Admin Config

**Véhicules avec logbook requis**:
```
Véhicule #123:
  - Logbook: Required ✅
  - Équipement checklist:
    [ ] Outils de base
    [ ] Équipement électrique
    [ ] Équipement hydraulique
    [ ] Pièces courantes
    
Véhicule #456:
  - Logbook: Not required ❌
  - Simple readiness check
```

### Geofence Exit Auto-Detection

**Service**: `lib/services/geofencing.ts`

```typescript
// Detect when tech exits service point geofence
onGeofenceExit(servicePointId, () => {
  if (state === 'PREPARATION') {
    // Auto-trigger START_TRAVEL_TO_SITE
    executeTransition('START_TRAVEL_TO_SITE', {
      estimatedMinutes: calculateTravelTime(),
      toleranceMinutes: calculateTolerance(),
      distanceKm: calculateDistance(),
    });
  }
});
```

---

## ✅ Status: Debug Buttons Ready

Phase PREPARATION testable avec:
- ✅ Transition ACCEPT fonctionne
- ✅ Breadcrumb shows PREPARATION
- ✅ Timer active (10 min)
- ✅ Debug buttons visible
- ✅ Can simulate logbook + geofence exit

**Test now**: 
1. Create new incident (+ button)
2. Accept intervention
3. See PREPARATION phase
4. Use debug buttons to test transitions! 🚀
