# Corrections Appliquées - Cohérence DB/API/UI

**Date**: 2025-11-21  
**Status**: ✅ En cours

---

## ✅ Phase 1: Bugs Critiques (COMPLETE)

### Fix #1: incident.state → incident.status

**Fichiers corrigés** (3):
1. ✅ `app/api/super-admin/incidents/route.ts`
2. ✅ `app/api/super-admin/recycle-bin/route.ts`
3. ✅ `components/super-admin/MasterCleanup.tsx`

**Changement**:
```diff
- state: incident.state  // Colonne inexistante
+ status: incident.status  // Colonne correcte
```

**Résultat**: Master Cleanup et RecycleBin affichent status correctement

---

## ✅ Phase 2: Filtrer deleted_at (EN COURS)

### Fichiers Corrigés (6/13)

**1. ✅ app/api/tech/interventions/route.ts**
- Ajouté import `sql`
- Filtré query active: `deleted_at IS NULL`
- Filtré query archived: `deleted_at IS NULL`
- Filtré query all: `deleted_at IS NULL`

**2. ✅ app/api/dispatcher/incidents/route.ts**
- Ajouté import `sql`, `and`
- Filtré GET list: `deleted_at IS NULL`

**3. ✅ app/api/map/live-incidents/route.ts**
- Ajouté import `sql`
- Filtré live incidents: `deleted_at IS NULL`

**4. ✅ app/api/dashboard/stats/route.ts**
- Filtré count interventions: `deleted_at IS NULL`

**5. ✅ app/api/dispatcher/incidents/[id]/cancel/route.ts**
- Ajouté import `sql`, `and`
- Filtré lookup incident: `deleted_at IS NULL`

**6. ✅ app/api/dispatcher/incidents/[id]/assign/route.ts**
- Ajouté import `sql`
- Filtré lookup incident: `deleted_at IS NULL`

### Fichiers Restants (7/13)

**7. ⏳ app/api/accounting/intervention/[id]/route.ts**
**8. ⏳ app/api/accounting/queue/route.ts**
**9. ⏳ app/api/intervention/[id]/proposal/route.ts**
**10. ⏳ app/api/incidents/[id]/route.ts**
**11. ⏳ app/api/incidents/[id]/report/route.ts**
**12. ⏳ app/api/accounting/invoice/create/route.ts**
**13. ⏳ app/api/accounting/invoice/preview/route.ts**

---

## Pattern Appliqué

### Import
```typescript
import { sql, and } from 'drizzle-orm';  // Si pas déjà présent
```

### Query Single Incident
```typescript
// AVANT
.where(eq(incident.id, incidentId))

// APRÈS
.where(and(
  eq(incident.id, incidentId),
  sql`${incident.deletedAt} IS NULL`
))
```

### Query List Incidents
```typescript
// AVANT
.where(existingConditions)

// APRÈS
.where(and(
  existingConditions,
  sql`${incident.deletedAt} IS NULL`
))
```

---

## Progression

**Phase 1**: ✅ 100% (3/3 fichiers)  
**Phase 2**: ⏳ 46% (6/13 fichiers)  
**Phase 3**: ⏸️ Pas commencé (helpers refactor)

**Temps Écoulé**: 15 min  
**Temps Restant**: 20 min (7 fichiers)

---

## Résultat Attendu Après Corrections Complètes

### Dashboards
- ✅ Tech: Seulement interventions actives (non-supprimées)
- ✅ Dispatcher: Seulement incidents actifs
- ✅ Comptabilité: Seulement interventions actives
- ✅ Carte: Seulement incidents actifs

### Master Cleanup
- ✅ Liste montre status correct (pas undefined)
- ✅ Compte seulement incidents actifs
- ✅ Suppression fonctionne

### Recycle Bin
- ✅ Liste montre status correct
- ✅ Voir seulement éléments supprimés
- ✅ Restore/Purge fonctionnent

---

## Tests Post-Corrections

### Test 1: Master Cleanup
```
1. Navigate /super-admin
2. ✅ Voir status correct (pas undefined)
3. Delete 1 incident
4. ✅ Count diminue
5. Dashboard tech → ✅ Incident disparu
```

### Test 2: Recycle Bin
```
1. Navigate /super-admin/recycle-bin
2. ✅ Voir incident supprimé
3. ✅ Status affiché
4. Restore
5. ✅ Dashboard tech → Incident réapparaît
```

### Test 3: Dashboards Filtrés
```
1. Delete incident
2. Tech dashboard → ✅ Pas visible
3. Dispatcher → ✅ Pas visible
4. Carte → ✅ Pas visible
5. Comptabilité → ✅ Pas visible
```

---

## Prochaine Étape

**Je continue** les 7 fichiers restants (20 min)

**Ensuite**: Tests complets pour validation

**Pas d'interruption nécessaire** - Je travaille méthodiquement
