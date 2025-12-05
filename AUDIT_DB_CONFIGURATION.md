# Audit: Configuration Database - État Actuel

**Date**: 2025-11-21  
**Status**: 🔍 Investigation en cours

## 🚨 PROBLÈME IDENTIFIÉ

**Symptôme**: Cleanup "Delete All" ne supprime pas les données visibles dans le dashboard tech

**Hypothèse**: Deux fichiers DB différents utilisés par différentes parties de l'app

---

## Fichiers DB Trouvés

### Dans `.data/`:
1. **local.db** - Créé par mes scripts d'initialisation
2. **mad_crm.db** - Utilisé par l'app (selon .env.local)
3. **local.db.backup** - Backup inutile de local.db

---

## Configuration Actuelle

### 1. lib/db.ts (Source de vérité principale)
```typescript
const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});
```
**Utilise**: `mad_crm.db` par défaut

### 2. .env.local
```
DATABASE_URL=file:.data/mad_crm.db
```
**Configure**: `mad_crm.db`

### 3. Mes scripts (7 scripts problématiques)
- `scripts/init-db.ts` → `local.db` ❌
- `scripts/check-media-table.ts` → `local.db` ❌
- `scripts/list-tables.ts` → `local.db` ❌
- `scripts/check-constraints.ts` → `local.db` ❌
- `scripts/apply-media-schema.ts` → `local.db` ❌
- `scripts/migrate-media-soft-delete.ts` → `local.db` ❌
- `scripts/compare-db-schemas.ts` → Les deux (pour comparaison)

---

## Conséquence

**Ce qui s'est probablement passé**:

1. **Initialisation** (scripts/init-db.ts):
   - J'ai créé 29 tables dans `local.db`
   - Colonnes KISS refactor ajoutées dans `local.db`
   - `local.db` = Schema complet, 0 données

2. **L'app Next.js**:
   - Lit/écrit dans `mad_crm.db`
   - Peut avoir schema différent (ancien)
   - Contient toutes les données réelles

3. **API Cleanup**:
   - Utilise `import { db } from '@/lib/db'`
   - Supprime dans `mad_crm.db` ✅ CORRECT
   - Mais peut crasher si schema incomplet?

---

## Questions à Vérifier

### Q1: mad_crm.db a-t-il le schema complet?
**Test**: Compter tables dans mad_crm.db
- Si 29 tables → Schema complet ✅
- Si < 29 tables → Schema incomplet ❌

### Q2: mad_crm.db a-t-il les colonnes KISS refactor?
**Test**: PRAGMA table_info(media_asset) sur mad_crm.db
- Si deleted_at, phase, label présents → Complet ✅
- Si manquants → Incomplet ❌

### Q3: Quelle DB contient les données réelles?
**Test**: SELECT COUNT(*) FROM incident
- local.db: Probablement 0 (juste initialisé)
- mad_crm.db: Probablement > 0 (données réelles)

### Q4: API cleanup a-t-il réellement fonctionné?
**Test**: Logs serveur pendant cleanup
- Erreurs SQL → Schema mad_crm.db incomplet
- Pas d'erreurs → Cleanup a fonctionné mais peut-être pas la bonne DB?

---

## Scénarios Possibles

### Scénario A: mad_crm.db schema complet, data présente
**État**:
- mad_crm.db: 29 tables + colonnes KISS + données réelles ✅
- local.db: 29 tables + colonnes KISS + 0 données (inutile)

**Solution Simple**:
- Supprimer local.db
- Corriger les 7 scripts pour utiliser mad_crm.db
- Cleanup fonctionnera

### Scénario B: mad_crm.db schema incomplet, data présente
**État**:
- mad_crm.db: Anciennes tables (sans KISS colonnes) + données réelles ❌
- local.db: 29 tables + colonnes KISS + 0 données

**Solution**:
- Appliquer migrations sur mad_crm.db
- Corriger les scripts
- Cleanup fonctionnera

### Scénario C: mad_crm.db vide ou corrompu
**État**:
- mad_crm.db: Problème (0 tables ou tables cassées)
- local.db: Schema complet mais 0 données

**Solution**:
- Copier local.db → mad_crm.db
- OU
- Reconfigurer app pour utiliser local.db

---

## Plan de Redressement (Selon Scénario)

### Option 1: Consolidation sur mad_crm.db (RECOMMANDÉ)

**Étapes**:
1. Vérifier schema mad_crm.db (complet ou pas)
2. Si incomplet: Appliquer migrations sur mad_crm.db
3. Corriger 7 scripts: `local.db` → `mad_crm.db`
4. Supprimer local.db et local.db.backup
5. Tester cleanup fonctionne

**Avantages**:
- Respecte config actuelle (.env.local)
- Nom logique (mad_crm.db)
- Juste corriger scripts

### Option 2: Consolidation sur local.db

**Étapes**:
1. Vérifier que local.db a schema complet (oui)
2. Modifier .env.local: `DATABASE_URL=file:.data/local.db`
3. Copier données de mad_crm.db → local.db
4. Supprimer mad_crm.db
5. Restart serveur

**Avantages**:
- Mes scripts déjà corrects
- Nom plus simple

**Désavantages**:
- Change config existante
- Moins logique (pourquoi "local"?)

### Option 3: DB Unifiée avec nom clair

**Nouveau nom**: `production.db` ou `app.db`

**Étapes**:
1. Renommer mad_crm.db → production.db
2. Modifier .env.local
3. Modifier lib/db.ts default
4. Corriger scripts
5. Documentation claire

**Avantages**:
- Nom très clair
- Fresh start

**Désavantages**:
- Plus de changements
- Plus complexe

---

## Vérifications Nécessaires (AVANT action)

### Check 1: Schema mad_crm.db
```bash
# Compter tables
npm exec tsx scripts/list-tables.ts  # (après correction pour mad_crm.db)

# Vérifier colonnes media_asset
npm exec tsx scripts/check-media-table.ts  # (après correction)
```

**Attendu**:
- 29 tables si complet
- 17 colonnes dans media_asset si KISS refactor appliqué

### Check 2: Data mad_crm.db
```bash
# Compter incidents
npm exec tsx scripts/count-incidents.ts  # (après correction)
```

**Attendu**:
- > 0 incidents si données réelles présentes

### Check 3: Tous les imports DB
```bash
grep -r "import.*db.*from" app/
grep -r "import.*db.*from" components/
```

**Attendu**:
- Tous utilisent `import { db } from '@/lib/db'`
- Aucun ne crée sa propre connexion

---

## Ma Recommandation (AVANT vérification complète)

**Recommandation préliminaire**: Option 1 (Consolidation sur mad_crm.db)

**Pourquoi**:
1. C'est la config actuelle (.env.local déjà configuré)
2. Nom logique (nom du projet)
3. Moins de changements (juste corriger scripts)
4. App déjà configurée pour

**Mais AVANT de décider**, je dois:
1. ✅ Vérifier schema de mad_crm.db
2. ✅ Vérifier data dans mad_crm.db
3. ✅ Comparer les deux complètement

---

## Prochaine Étape

**J'attends** que le script `compare-db-schemas.ts` se termine pour avoir le rapport complet.

**Ensuite** je te présenterai:
1. État exact des 2 DB (tables, colonnes, data)
2. Recommandation basée sur les faits
3. Plan de redressement détaillé

**Pas de code avant ton accord** ✅
