# Media Upload KISS Refactor - Progress

**Date**: 2025-11-21  
**Status**: En cours (P1 partiel)

## Objectif

Simplifier l'architecture upload médias:
- Upload immédiat en DB (pas state local)
- Soft delete (undo possible)
- Modals = transitions phase (pas upload logic)
- Console révision native

## Progress

### ✅ P1: Schema + Plan (75%)
- ✅ Plan détaillé créé (`plans/2025-11-21_media-upload-kiss-refactor/plan.md`)
- ✅ Tasks créées (6 tasks)
- ✅ Schema modifié (`db/schema.ts`):
  - `deleted_at`: INTEGER (timestamp or null)
  - `phase`: TEXT ('arrival', 'diagnostic', 'repair', 'finalization')
  - `label`: TEXT ('VIN', 'Odomètre', 'Vidéo diagnostic', etc.)
  - `display_order`: INTEGER DEFAULT 0
  - `reviewed_by`: TEXT (foreign key user.id)
  - `reviewed_at`: INTEGER (timestamp)
  - Indexes: `idx_media_incident_phase`, `idx_media_deleted`
- ✅ Migration générée (`drizzle/0006_rapid_master_chief.sql`)
- ⏸️ Migration DB en attente (problèmes drizzle-kit push)

### ⏸️ P2: API Routes (0%)
- Pas commencé

### ⏸️ P3: MediaManager v2 (0%)
- Pas commencé

### ⏸️ P4: PhotoCapture v2 (0%)
- Pas commencé

### ⏸️ P5: VideoRecorder v2 (0%)
- Pas commencé

### ⏸️ P6: Simplifier Modals (0%)
- Pas commencé

## Problème actuel

### drizzle-kit push issues
1. Warning data loss sur colonnes invoice (non-lié)
2. Warning display_order NOT NULL sans défaut (mais DEFAULT 0 présent!)
3. Foreign key constraint failed

### Solutions possibles

**Option A**: Continuer avec migration manuelle
- Créer script SQL direct
- Exécuter via sqlite3 CLI
- Valider colonnes + indexes
- Continuer avec P2

**Option B**: Reset test DB et continuer
- Backup `.data/local.db`
- `db:push` avec `--force`
- Accepter data loss (c'est test data)
- Continuer rapidement

**Option C**: Ignorer migration pour l'instant
- Travailler sur code (P2-P6)
- Appliquer schema plus tard
- Tests sur données mockées

## Recommandation

**Option B** - Reset + Continue

**Rationale**:
1. C'est environnement dev local
2. Data loss acceptable (test data)
3. Plus rapide pour avancer sur l'essentiel
4. Production n'est pas affectée

**Commande**:
```bash
# Backup
cp .data/local.db .data/local.db.backup

# Force push
npm run db:push -- --force

# Vérifier
sqlite3 .data/local.db "PRAGMA table_info(media_asset);"
```

## Prochaines étapes

Après migration réussie:
1. ✅ Valider colonnes ajoutées
2. 🎯 P2: API Routes (15min)
3. 🎯 P4: PhotoCapture v2 upload immédiat (20min)
4. 🎯 P3: MediaManager v2 fetch DB (30min)
5. 🎯 P6: Simplifier ArrivalModal (10min)
6. ✅ Tests E2E

## Timing estimé

- **Déjà investi**: 30min (plan + schema)
- **Restant**: 2h
- **Total**: 2h30min ✓ Dans les temps

## Fichiers créés

1. `plans/2025-11-21_media-upload-kiss-refactor/plan.md` - Plan complet
2. `plans/2025-11-21_media-upload-kiss-refactor/tasks.json` - Tasks tracker
3. `db/schema.ts` - Schema modifié
4. `drizzle/0006_rapid_master_chief.sql` - Migration générée
5. `scripts/migrate-media-soft-delete.ts` - Script migration manuel
6. Ce fichier - Progress tracker

## Questions pour user

1. **DB Reset OK?** - Accepter data loss en dev pour avancer?
2. **Skip migration?** - Continuer sur code, migration plus tard?
3. **Pause refactor?** - Revenir au quick fix bugs timing?

Attendre direction user avant continuer.
