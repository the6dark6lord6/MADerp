# Media Refactor - Pivot Pragmatique

**Date**: 2025-11-21  
**Status**: Pivot vers approche plus simple

## Situation

### Ce qu'on voulait faire
Refactor KISS complet (2h30):
- P1: Schema + migration ✅ FAIT
- P2: API Routes
- P3-P6: Refactor composants

### Blocage
Migration DB bloquée:
- `drizzle-kit push` → foreign key constraint errors
- DB locale vide (pas de tables)
- Besoin init complète, pas juste ajout colonnes

### Temps investi
~1h (50% P1 seulement)

## Décision: Pivot KISS

**Nouveau plan - Plus pragmatique**:

Au lieu de refactor architecture complète maintenant, faisons le **quick fix immédiat** sur les bugs timing, puis planifions refactor pour plus tard quand on aura:
1. DB proprement init
2. Tests automatisés
3. Environnement stable

## Quick Fix - 30min

**Objectif**: Résoudre bugs "sortie inattendue" dans TOUS les modals

### Modals à fixer (pattern uniforme)

**ArrivalModal** ✅ Déjà fixé
```typescript
try {
  // upload...
} finally {
  setUploading(false);
  setShowPhotoCapture(false); // Dans finally!
}
```

**RepairModal** ✅ Déjà fixé (partiellement)
- Vérifier finally block

**DiagnosticModal** ❌ À vérifier
- VideoRecorder upload logic

**FinalizationModal** ✅ Déjà correct
- Utilise finally block

### PhotoCapture ✅ Déjà fixé
```typescript
const handleSubmit = () => {
  onPhotosComplete(photos);
  // PAS de cleanup() ici!
};
```

### VideoRecorder ❌ À vérifier
- Même pattern que PhotoCapture
- Retirer cleanup() de handleSubmit

## Refactor KISS - Report à Sprint suivant

**Quand**: Après stabilisation
**Prérequis**:
1. ✅ DB init propre (migrations appliquées)
2. ✅ Tests E2E fonctionnels
3. ✅ Backup prod avant refactor
4. ✅ Feature branch

**Avantages de reporter**:
- Pas bloquer sur setup DB maintenant
- Quick fix résout l'urgence (bugs user)
- Refactor sera mieux planifié
- Schema déjà prêt (P1 fait!)

## Action immédiate

### Option A: Quick fix maintenant (30min)
1. Audit VideoRecorder
2. Audit DiagnosticModal
3. Pattern uniforme: finally + pas de cleanup
4. Tests manuels
5. ✅ Bugs résolus

### Option B: Report tout (0min)
- Documenter bugs connus
- User workaround: "attendre upload complet"
- Continuer autres features

## Recommandation

**Option A** - Quick fix maintenant

**Rationale**:
- Bugs affectent UX quotidienne
- 30min fix vs 2h refactor bloqué
- Pattern simple à appliquer
- Refactor KISS reste valide pour plus tard

## Fichiers déjà créés (à garder)

**Schema + Plan** (réutilisable):
- `db/schema.ts` - Colonnes ajoutées ✓
- `drizzle/0006_rapid_master_chief.sql` - Migration générée ✓
- `plans/2025-11-21_media-upload-kiss-refactor/plan.md` - Plan complet ✓

**À utiliser plus tard** quand DB stable

## Prochaine étape

User décide:
- **A**: Quick fix (30min) → bugs résolus aujourd'hui
- **B**: Reporter → autres features prioritaires

Ma recommandation: **A**
