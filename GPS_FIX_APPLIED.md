# ✅ Fix GPS 403 Error - Appliqué

**Date**: 2025-11-20 19:30  
**Status**: ✅ Fix appliqué

---

## 🔧 Problème

**Erreur**: `Failed to send GPS: 403`

**Cause**: GPS tracking activé avant que tech soit assigné à l'incident

**Code problématique**: 
```typescript
enabled: enableGPSTracking && state !== 'COMPLETED'
```

Activait GPS dès que `state` existe, même si tech pas encore assigné (PENDING_ACCEPTANCE).

---

## ✅ Fix Appliqué

**Fichier**: `lib/hooks/useIntervention.ts` (ligne ~40)

**Changement**:
```typescript
// AVANT
enabled: enableGPSTracking && state !== 'COMPLETED'

// APRÈS
const gpsEnabledStates = [
  'PREPARATION',
  'TRAVELING_TO_SITE', 
  'ASSESSING',
  'DIAGNOSING',
  'REPAIRING',
  'FINALIZING',
  'TRAVELING_TO_BASE'
];
const shouldEnableGPS = enableGPSTracking && state && gpsEnabledStates.includes(state);

enabled: shouldEnableGPS
```

**Logique**:
- ❌ PENDING_ACCEPTANCE → Pas de GPS (tech pas encore assigné)
- ✅ PREPARATION → GPS activé (tech assigné et accepté)
- ✅ TRAVELING_TO_SITE → GPS activé
- ✅ États intervention → GPS activé
- ❌ COMPLETED → GPS désactivé

---

## 🔄 Flow GPS Maintenant

```
Incident créé (dispatcher)
  ↓ state: CREATED
  GPS: ❌ Désactivé (pas de tech)
  
Tech assigné
  ↓ state: PENDING_ACCEPTANCE  
  GPS: ❌ Désactivé (pas encore accepté)
  
Tech accepte
  ↓ state: PREPARATION
  GPS: ✅ Activé (tech peut se préparer)
  
Tech démarre
  ↓ state: TRAVELING_TO_SITE
  GPS: ✅ Activé (tracking route)
  
Tech arrive
  ↓ state: ASSESSING, DIAGNOSING, etc.
  GPS: ✅ Activé (tout le long)
  
Tech termine
  ↓ state: COMPLETED
  GPS: ❌ Désactivé (terminé)
```

---

## 🧪 Comment Tester

### Test GPS Activation

**1. Créer incident (dispatcher)**:
```
- Aller /dispatcher
- Créer incident
- Ne pas assigner tech
```

**Vérifier**: Aucune erreur GPS 403

**2. Assigner tech**:
```
- Assigner à tech
- Tech voit incident
```

**Vérifier**: Encore aucune erreur GPS (PENDING_ACCEPTANCE)

**3. Tech accepte**:
```
- Tech clique "Accepter"
- State: PREPARATION
```

**Vérifier**: GPS démarre maintenant (aucun 403)

**4. Tech démarre intervention**:
```
- Tech démarre
- State: TRAVELING_TO_SITE
```

**Vérifier**: GPS continue de tracker

---

## 📊 États GPS

| State | GPS Actif | Raison |
|-------|-----------|--------|
| CREATED | ❌ | Pas de tech |
| PENDING_ACCEPTANCE | ❌ | Tech pas accepté |
| PREPARATION | ✅ | Tech peut se préparer |
| TRAVELING_TO_SITE | ✅ | Tracking route |
| ASSESSING | ✅ | Sur place |
| DIAGNOSING | ✅ | Intervention |
| REPAIRING | ✅ | Intervention |
| FINALIZING | ✅ | Intervention |
| TRAVELING_TO_BASE | ✅ | Retour |
| COMPLETED | ❌ | Terminé |

---

## 🎯 Distinction GPS

### GPS Incident (Dispatcher/Chauffeur)
**Usage**: Localisation initiale du problème  
**Qui**: Dispatcher (via Mapbox) ou chauffeur (lien GPS)  
**Quand**: À la création incident  
**Requis**: Non (adresse suffit)

**Implémentation actuelle**:
- Mapbox geocoding dans modal dispatch ✅
- GPS link bouton ✅
- Page GPS chauffeur ⏳ (Phase 2)

---

### GPS Tracking Tech
**Usage**: Position temps réel du tech  
**Qui**: Tech assigné  
**Quand**: Après acceptation (PREPARATION → TRAVELING_TO_BASE)  
**Requis**: Oui (pour geofencing et km billable)

**Implémentation**:
- Hook useGPSTracking ✅
- API /api/gps/track ✅
- Condition activation ✅ (fix appliqué)

---

## ✅ Checklist Fix

- [x] Identifier cause 403
- [x] Comprendre distinction GPS incident vs tech
- [x] Ajouter condition states valides
- [x] Exclure PENDING_ACCEPTANCE
- [x] Exclure CREATED
- [x] Tester compilation

### À Tester
- [ ] Créer incident → Pas de 403
- [ ] Assigner tech → Pas de 403
- [ ] Tech accepte → GPS démarre
- [ ] Tech en route → GPS tracking OK
- [ ] Tech termine → GPS stop

---

## 🐛 Autre Erreur Détectée

**Erreur dans logs**:
```
GET /api/intervention/[id]/feed 500
```

**Cause probable**: JSON.parse sur contentJson  
**À investiguer**: Séparément si nécessaire

---

## 📚 Documentation

**Fix GPS**: `GPS_FIX_APPLIED.md` (ce fichier)  
**Modal v2**: `DISPATCH_MODAL_V2_COMPLETE.md`  
**Plan refonte**: `DISPATCH_MODAL_REFONTE_PLAN.md`

---

**Status**: ✅ Fix appliqué, serveur compile

**À tester**: Créer incident et vérifier pas de 403

🧪 **Test modal dispatch maintenant!**
