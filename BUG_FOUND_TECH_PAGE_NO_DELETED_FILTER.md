# BUG TROUVÉ: Tech Page Ne Filtre Pas Incidents Supprimés

**Date**: 2025-11-22  
**Sévérité**: 🔴 CRITIQUE  
**Status**: ✅ CORRIGÉ

---

## 🐛 Le Problème

### Symptôme
Après avoir utilisé "Delete All" dans Master Cleanup, un incident fantôme persiste dans l'UI Tech et le modal "Arrivé sur site!" s'ouvre automatiquement.

### Cause Racine
La query dans `app/tech/page.tsx` **NE FILTRAIT PAS** `deleted_at IS NULL`.

---

## 🔍 Code Problématique

### Avant (BUGUÉ) ❌

```typescript
// app/tech/page.tsx (ligne 42-54)
const incidentsQuery = db
  .select()
  .from(incident)
  .where(
    pendingIncidentIds.length > 0
      ? or(
          eq(incident.assignedTechId, session.user.id),
          inArray(incident.id, pendingIncidentIds),
        )
      : eq(incident.assignedTechId, session.user.id),
  )
  .orderBy(incident.createdAt);

const activeIncidents = await incidentsQuery;
```

**Problème**: Aucun filtre sur `deleted_at` → Retourne TOUS les incidents (actifs ET supprimés)

---

## ✅ Solution Appliquée

### Après (CORRIGÉ) ✅

```typescript
// app/tech/page.tsx (ligne 42-61)
const incidentsQuery = db
  .select()
  .from(incident)
  .where(
    and(
      // Filter by tech assignment or pending proposals
      pendingIncidentIds.length > 0
        ? or(
            eq(incident.assignedTechId, session.user.id),
            inArray(incident.id, pendingIncidentIds),
          )
        : eq(incident.assignedTechId, session.user.id),
      // CRITICAL: Filter out deleted incidents
      sql`${incident.deletedAt} IS NULL`
    )
  )
  .orderBy(incident.createdAt);

const activeIncidents = await incidentsQuery;
```

**Fix**: Ajout de `and()` avec `sql`${incident.deletedAt} IS NULL``

---

## 📊 Impact

### Avant Fix
1. Master Cleanup soft-delete incident (`deleted_at = timestamp`)
2. DB contient 11 incidents avec `deleted_at IS NOT NULL`
3. Tech page charge incidents **sans filtrer** deleted_at
4. Incident supprimé apparaît dans UI
5. State machine détecte état ASSESSING
6. Modal "Arrivé sur site!" s'ouvre automatiquement
7. User confus → Cache clear ne résout rien (car c'est pas un problème de cache!)

### Après Fix
1. Master Cleanup soft-delete incident
2. Tech page filtre `deleted_at IS NULL` ✅
3. Query retourne 0 incidents
4. UI affiche "Aucune intervention"
5. Pas de modal fantôme ✅

---

## 🎓 Pourquoi Ça N'a Pas Été Détecté Avant

### Confusion Cache vs DB

Le symptôme (modal s'ouvre automatiquement) ressemblait à un problème de:
- ✅ localStorage persisting state → Vidé, mais problème persiste
- ✅ sessionStorage → Vidé, mais problème persiste
- ✅ IndexedDB → Vidé, mais problème persiste
- ✅ Service Worker cache → Vidé, mais problème persiste

**En réalité**: Le problème était côté SERVER (query DB manquante de filtre)

### Audit DB Trompeur

Le script `check-incidents-in-db.ts` montrait correctement:
```
Active incidents (deleted_at IS NULL): 0
```

Mais on n'a pas vérifié ce que la **page Tech elle-même** chargeait.

---

## 🔧 Fichiers Modifiés

### Modifié
- `app/tech/page.tsx`
  - Ajout `sql` dans imports
  - Ajout `and()` wrapper avec `deleted_at IS NULL` filter

### Aucun Autre Fichier
- L'API `/api/tech/interventions` filtrait déjà correctement
- Seulement la **page Server Component** avait le bug

---

## 🧪 Test de Validation

### Test Case: Delete All puis Check Tech UI

**Avant Fix**:
```
1. Super Admin → Delete All
2. DB: 11 incidents soft-deleted ✅
3. Navigate to /tech
4. Page charge 11 incidents ❌ (bug!)
5. Premier incident shown, modal opens ❌
```

**Après Fix**:
```
1. Super Admin → Delete All
2. DB: 11 incidents soft-deleted ✅
3. Navigate to /tech
4. Query filtre deleted_at IS NULL ✅
5. Page charge 0 incidents ✅
6. UI shows "Aucune intervention" ✅
7. No phantom modal ✅
```

---

## 📋 Autres Pages à Vérifier

Ce pattern devrait être vérifié dans TOUTES les pages qui chargent incidents:

### Pages Vérifiées (OK ✅)
- `/api/tech/interventions` ✅ (filtre correctement)
- `/api/dispatcher/incidents` ✅ (filtre correctement)
- `/api/super-admin/incidents` ✅ (filtre correctement)
- Voir `SESSION_2025-11-21_FIXES.md` pour liste complète

### Pages Problématiques (CORRIGÉES)
- ❌ → ✅ `/tech/page.tsx` (ce fix)

---

## 🎯 Leçon Apprise

### Pattern Obligatoire

**TOUTE query qui lit `incident` DOIT inclure**:

```typescript
import { sql } from 'drizzle-orm';

db.select()
  .from(incident)
  .where(and(
    // ... autres conditions
    sql`${incident.deletedAt} IS NULL`  // ← OBLIGATOIRE
  ))
```

### Exception
Seulement pages Super Admin qui gèrent explicitement la corbeille peuvent filtrer `IS NOT NULL`.

---

## 🔍 Pourquoi Le Bug Était Difficile à Trouver

### Indices Trompeurs

1. **Modal s'ouvre** → Pensé que c'était localStorage state
2. **Cache clear n'aide pas** → Pensé que c'était IndexedDB
3. **DB script montre 0 actifs** → Pensé que DB était OK
4. **API `/api/tech/interventions` OK** → Pensé que backend était OK

### Vraie Cause

La **page Server Component** chargeait directement de la DB avec query buggée, **bypassing l'API**.

---

## ✅ Validation

### Checklist
- [x] Bug identifié (page tech no filter)
- [x] Fix appliqué (add `sql deleted_at IS NULL`)
- [x] Import `sql` ajouté
- [x] Code compile sans erreur
- [ ] Test manuel: Delete All → Navigate /tech → No incident ← À TESTER

---

## 📝 Notes Additionnelles

### Pourquoi Server Component Direct Query?

Next.js 15 permet aux Server Components de query directement la DB sans passer par API. C'est performant MAIS:

**Risque**: Query peut manquer de patterns/filters que l'API implémente

**Solution**: 
1. Utiliser helper functions (`activeIncidents()` filter)
2. OU toujours router via API
3. OU strict code review des queries

---

**Status**: ✅ Bug corrigé, à tester manuellement  
**Next**: Reload page /tech et confirmer incident fantôme disparu
