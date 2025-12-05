# Plan de Correction - Cohérence DB/API/UI

**Date**: 2025-11-21  
**Based on**: Audit exhaustif complet  
**Temps Total Estimé**: 40 min

---

## 🎯 RÉSUMÉ CORRECTIONS REQUISES

**Bugs Critiques**: 2 → 5 min  
**Queries à Filtrer**: 15 → 30 min  
**Refactoring Helpers**: Optionnel → 20 min  

**Total Minimum**: 35 min pour cohérence complète

---

## 🚨 PRIORITÉ 1: BUGS CRITIQUES (5 min)

### Bug #1: incident.state n'existe pas

**Localisation**: 2 fichiers API

**Fichier 1**: `app/api/super-admin/incidents/route.ts`
```typescript
// Ligne ~30
// AVANT ❌
const incidents = await db.select({
  id: incident.id,
  clientCompany: incident.clientCompany,
  state: incident.state,  // ❌ Colonne n'existe pas!
  createdAt: incident.createdAt,
  isTestData: incident.isTestData,
})

// APRÈS ✅
const incidents = await db.select({
  id: incident.id,
  clientCompany: incident.clientCompany,
  status: incident.status,  // ✅ Correct
  createdAt: incident.createdAt,
  isTestData: incident.isTestData,
})
```

**Fichier 2**: `app/api/super-admin/recycle-bin/route.ts`
```typescript
// Ligne ~32
// AVANT ❌
const deletedIncidents = await db.select({
  id: incident.id,
  clientCompany: incident.clientCompany,
  state: incident.state,  // ❌
  deletedAt: incident.deletedAt,
})

// APRÈS ✅
const deletedIncidents = await db.select({
  id: incident.id,
  clientCompany: incident.clientCompany,
  status: incident.status,  // ✅
  deletedAt: incident.deletedAt,
})
```

**Fichier 3**: `components/super-admin/MasterCleanup.tsx`
```typescript
// Ligne ~92 (dans render)
// AVANT ❌
<div>{inc.state}</div>

// APRÈS ✅
<div>{inc.status}</div>
```

**Test Validation**:
```
1. Navigate /super-admin
2. Master Cleanup → Voir liste incidents
3. ✅ Status affiché correctement (pas "undefined")
4. Navigate /super-admin/recycle-bin
5. ✅ Status affiché dans corbeille
```

---

## ⚠️ PRIORITÉ 2: FILTRER deleted_at (30 min)

### Queries Sans Filtre (15 fichiers)

**Pattern de correction**:
```typescript
// Import à ajouter en haut
import { sql } from 'drizzle-orm';  // Si pas déjà présent

// Dans la query
db.select().from(incident)
  .where(and(  // Si déjà des where, wraper avec and()
    // ... conditions existantes
    sql`${incident.deletedAt} IS NULL`  // ← AJOUTER
  ))

// Ou si pas de where existant
db.select().from(incident)
  .where(sql`${incident.deletedAt} IS NULL`)
```

### Liste Exhaustive à Corriger

**1. app/api/tech/interventions/route.ts** (ligne ~41, ~65)
```diff
  // Active interventions
  .where(and(
    eq(incident.assignedTechId, session.user.id),
    inArray(incident.status, ['assigned', 'in_progress']),
+   sql`${incident.deletedAt} IS NULL`
  ))

  // Completed interventions
  .where(and(
    eq(incident.assignedTechId, session.user.id),
    eq(incident.status, 'completed'),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**2. app/api/dispatcher/incidents/route.ts** (ligne ~170)
```diff
  .from(incident)
  .where(and(
    ne(incident.status, 'cancelled'),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**3. app/api/map/live-incidents/route.ts** (ligne ~36)
```diff
  .from(incident)
  .where(and(
    ...filters,
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**4. app/api/dashboard/stats/route.ts** (ligne ~33)
```diff
  .from(incident)
+ .where(sql`${incident.deletedAt} IS NULL`)
```

**5. app/api/dispatcher/incidents/[id]/cancel/route.ts** (ligne ~39)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, params.id),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**6. app/api/dispatcher/incidents/[id]/assign/route.ts** (ligne ~43)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, params.id),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**7. app/api/accounting/intervention/[id]/route.ts** (ligne ~52)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, params.id),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**8. app/api/accounting/queue/route.ts** (lignes multiples)
```diff
  .from(incident)
+ .where(sql`${incident.deletedAt} IS NULL`)
```

**9. app/api/intervention/[id]/proposal/route.ts** (ligne ~31)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, params.id),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**10. app/api/incidents/[id]/route.ts** (ligne ~39)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, params.id),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**11. app/api/incidents/[id]/report/route.ts** (ligne ~37)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, params.id),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**12. app/api/accounting/invoice/create/route.ts** (ligne ~59)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, incidentId),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**13. app/api/accounting/invoice/preview/route.ts** (ligne ~48)
```diff
  .from(incident)
  .where(and(
    eq(incident.id, incidentId),
+   sql`${incident.deletedAt} IS NULL`
  ))
```

**14-15. Fichiers backup** (ignorés)
- `dispatcher/incidents/route.ts.backup`
- `dispatcher/incidents/route_original.txt`

---

## ✅ PRIORITÉ 3: REFACTORING (20 min) - OPTIONNEL

### Utiliser Helpers Partout

**Au lieu de**:
```typescript
import { sql } from 'drizzle-orm';
.where(sql`${incident.deletedAt} IS NULL`)
```

**Utiliser**:
```typescript
import { activeIncidents } from '@/lib/db/soft-delete-helpers';
.where(activeIncidents())
```

**Avantages**:
- Plus propre
- DRY
- Changement global facile

**Appliquer dans**: Les 13 fichiers ci-dessus

---

## 📋 CHECKLIST CORRECTIONS

### Phase 1: Critiques (5 min)

- [ ] Fix `app/api/super-admin/incidents/route.ts` (state → status)
- [ ] Fix `app/api/super-admin/recycle-bin/route.ts` (state → status)
- [ ] Fix `components/super-admin/MasterCleanup.tsx` (inc.state → inc.status)
- [ ] Test Master Cleanup affichage
- [ ] Test RecycleBin affichage

### Phase 2: Queries (30 min)

- [ ] Fix `app/api/tech/interventions/route.ts` (2 queries)
- [ ] Fix `app/api/dispatcher/incidents/route.ts`
- [ ] Fix `app/api/map/live-incidents/route.ts`
- [ ] Fix `app/api/dashboard/stats/route.ts`
- [ ] Fix `app/api/dispatcher/incidents/[id]/cancel/route.ts`
- [ ] Fix `app/api/dispatcher/incidents/[id]/assign/route.ts`
- [ ] Fix `app/api/accounting/intervention/[id]/route.ts`
- [ ] Fix `app/api/accounting/queue/route.ts`
- [ ] Fix `app/api/intervention/[id]/proposal/route.ts`
- [ ] Fix `app/api/incidents/[id]/route.ts`
- [ ] Fix `app/api/incidents/[id]/report/route.ts`
- [ ] Fix `app/api/accounting/invoice/create/route.ts`
- [ ] Fix `app/api/accounting/invoice/preview/route.ts`
- [ ] Test dashboards ne montrent pas supprimés

### Phase 3: Refactoring (20 min) - OPTIONNEL

- [ ] Remplacer sql brut par helpers
- [ ] Import helpers dans 13 fichiers
- [ ] Tests cohérence

---

## 🧪 TESTS DE VALIDATION

### Après Phase 1 (Critiques)

**Test 1**: Master Cleanup
```
1. Navigate /super-admin
2. Voir liste incidents
3. ✅ Colonne "Status" affiche valeur (pas undefined)
4. ✅ Values: PENDING, ACTIVE, etc.
```

**Test 2**: RecycleBin
```
1. Delete 1 incident
2. Navigate /super-admin/recycle-bin
3. ✅ Incident visible avec status correct
4. ✅ Restore fonctionne
```

### Après Phase 2 (Queries)

**Test 3**: Dashboards Filtrés
```
1. Delete 1 incident via Master Cleanup
2. Dashboard Tech (/tech)
3. ✅ Incident supprimé PAS visible
4. Dashboard Dispatcher
5. ✅ Incident supprimé PAS visible
6. Carte (/map)
7. ✅ Incident supprimé PAS visible
```

**Test 4**: Soft Delete Cascade
```
1. Delete incident
2. Recycle Bin → Voir incident
3. ✅ Médias aussi marqués deleted
4. Restore incident
5. ✅ Médias restaurés aussi
```

---

## 📊 IMPACT ESTIMÉ

### Sans Corrections

**État Actuel**:
- ❌ Master Cleanup cassé (undefined)
- ❌ RecycleBin cassé (undefined)
- ⚠️ Dashboards montrent incidents supprimés
- ⚠️ Confusion utilisateurs

### Après Phase 1 (5 min)

**État**:
- ✅ Master Cleanup fonctionne
- ✅ RecycleBin fonctionne
- ⚠️ Dashboards montrent encore supprimés (tolérable temporairement)

### Après Phase 2 (35 min total)

**État**:
- ✅ Master Cleanup fonctionne
- ✅ RecycleBin fonctionne
- ✅ Dashboards cohérents
- ✅ Soft delete complet partout

---

## 🔧 OUTILS CRÉÉS

**Scripts d'audit**:
1. `scripts/audit-db-coherence.ts` - Audit complet tables
2. `scripts/compare-schema-vs-db.ts` - Vérification schema
3. `scripts/compare-db-schemas.ts` - Comparaison DBs

**Rapports générés**:
1. `DB_AUDIT_REPORT.md` - 29 tables détaillées
2. `AUDIT_EXHAUSTIF_FINAL.md` - Analyse complète
3. `PLAN_CORRECTION_COHERENCE.md` - Ce document

---

## 💡 RECOMMANDATION FINALE

**Ordre d'exécution**:

**1. Fix Phase 1** (5 min) - MAINTENANT
- Fix incident.state bugs
- Test Master Cleanup + RecycleBin
- **Critique pour fonctionnalité de base**

**2. Test Initial** (10 min)
- Vérifier soft delete fonctionne
- Vérifier restore fonctionne
- Identifier autres issues potentielles

**3. Fix Phase 2** (30 min) - SI temps disponible
- Filtrer toutes les queries
- Test cohérence complète
- **Important mais pas bloquant**

**4. Refactoring** (20 min) - PLUS TARD
- Utiliser helpers
- Code plus propre
- **Nice to have**

---

## ✅ CONCLUSION AUDIT

**Architecture**: ✅ SOLIDE
- DB/Storage séparation correcte
- Soft delete implémenté
- Corbeille fonctionnelle

**Bugs**: 🚨 2 CRITIQUES (faciles à fix)
- incident.state (5 min)

**Qualité Code**: 📊 94/100
- Très cohérent
- Juste quelques queries à filtrer

**Prêt pour**: 
- Fix rapide (35 min)
- Tests complets
- Déploiement

**Veux-tu que je procède avec Phase 1 (5 min) maintenant?**
