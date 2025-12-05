# Plan: Media Upload KISS Refactor

**Date**: 2025-11-21  
**Objectif**: Simplifier upload médias - enregistrer immédiatement en DB, "Soumettre" = transition phase seulement

## Problème actuel

### Architecture complexe
```
User → Capture → Blob en mémoire → "Utiliser" → Upload async → State local → "Soumettre" → onSubmit(urls)
```

**Issues**:
- State local fragile (crash/refresh = perte)
- Timing bugs (cleanup vs async upload)
- Re-uploads si delete/re-add
- Complexité dans chaque modal

### Code smell: handlePhotoCaptureComplete
```typescript
// Dans CHAQUE modal (ArrivalModal, RepairModal, FinalizationModal)
const handlePhotoCaptureComplete = async (capturedPhotos) => {
  setUploading(true);
  try {
    for (const photo of capturedPhotos) {
      const result = await uploadMedia(photo.blob, {...}); // ⏱️ 2-5s
      // ...
    }
    setShowPhotoCapture(false); // Timing critique!
  } finally {
    setUploading(false);
  }
};
```

## Architecture KISS cible

### Nouveau flow
```
User → Capture → Upload immédiat → DB save → Fermer → MediaManager (fetch DB) → "Soumettre" → Phase transition
```

**Avantages**:
- ✅ DB = source of truth
- ✅ Pas de timing issues
- ✅ Refresh-safe
- ✅ Modals simplifiés (pas d'upload logic)
- ✅ Console révision native
- ✅ Soft delete = undo possible

## Schema DB - Ajout soft delete

### Modification `mediaAsset` table

**Colonnes à ajouter**:
```sql
-- Soft delete
deleted_at INTEGER -- timestamp or null

-- Phase/workflow tracking
phase TEXT -- 'arrival', 'diagnostic', 'repair', 'finalization'
label TEXT -- 'VIN', 'Odomètre', 'Vidéo diagnostic', etc.

-- Order/display
display_order INTEGER DEFAULT 0

-- Validation
reviewed_by TEXT -- user_id qui a validé
reviewed_at INTEGER -- timestamp
```

**Indexes**:
```sql
CREATE INDEX idx_media_incident_phase ON media_asset(incident_id, phase, deleted_at);
CREATE INDEX idx_media_deleted ON media_asset(deleted_at);
```

## Étapes d'implémentation

### P1: Schema + Migration (10min)

**Fichiers**:
- `db/schema.ts` - Ajouter colonnes à mediaAsset
- `drizzle/migrations/0XXX_media_soft_delete.sql` - Migration

**Validation**:
```bash
npm run db:generate
npm run db:migrate
```

### P2: API Routes - Soft Delete (15min)

**Endpoints à modifier**:
1. `POST /api/media/upload` - Ajouter phase, label
2. `GET /api/media/by-incident/[id]` - Filtrer deleted_at
3. `DELETE /api/media/[id]` - Soft delete (set deleted_at)
4. `PATCH /api/media/[id]` - Update label, display_order
5. `POST /api/media/[id]/restore` - Undelete (set deleted_at=null)

**Fichiers**:
- `app/api/media/upload/route.ts`
- `app/api/media/by-incident/[id]/route.ts` (NOUVEAU)
- `app/api/media/[id]/route.ts` (MODIFIER pour soft delete)

### P3: MediaManager v2 - Fetch DB (30min)

**Changements**:
```typescript
// AVANT
<MediaManager
  medias={photos} // State local
  onMediasChange={setPhotos}
/>

// APRÈS
<MediaManager
  incidentId={incidentId}
  phase="arrival" // 'arrival', 'diagnostic', 'repair', 'finalization'
  category="photo"
  onMediasChange={() => refetch()} // Trigger refresh
/>
```

**Features**:
- Fetch médias depuis `/api/media/by-incident/[id]?phase=arrival`
- Display avec labels
- Delete = soft delete API call
- Drag & drop pour réordonner (update display_order)
- "Undo delete" button si deleted < 5min ago

**Fichiers**:
- `components/media/MediaManager.tsx`

### P4: PhotoCapture v2 - Upload immédiat (20min)

**Changements**:
```typescript
// AVANT
const handleSubmit = () => {
  onPhotosComplete(photos); // Blobs
};

// APRÈS
const handleSubmit = async () => {
  setUploading(true);
  const uploadedIds = [];
  
  for (const photo of photos) {
    const result = await uploadMedia(photo.blob, {
      ...options,
      phase: currentPhase,
      label: photo.label,
    });
    if (result.success) {
      uploadedIds.push(result.mediaId);
    }
  }
  
  setUploading(false);
  onPhotosComplete(uploadedIds); // Juste IDs
};
```

**UI pendant upload**:
- Overlay "Téléversement en cours..."
- Progress bar (photo 2/4)
- Pas de fermeture avant upload complet
- Bouton disabled pendant upload

**Fichiers**:
- `components/media/PhotoCapture.tsx`

### P5: VideoRecorder v2 - Upload immédiat (20min)

**Identique à PhotoCapture**:
- Upload dès que vidéo enregistrée
- `onVideoComplete(mediaId)` au lieu de `onVideoComplete(blob)`
- Overlay + progress

**Fichiers**:
- `components/media/VideoRecorder.tsx`

### P6: Simplifier ArrivalModal (10min)

**AVANT**:
```typescript
const [photos, setPhotos] = useState<MediaData[]>([]);
const [uploading, setUploading] = useState(false);

const handlePhotoCaptureComplete = async (capturedPhotos) => {
  setUploading(true);
  // ... 40 lignes d'upload logic
  setPhotos(prev => [...prev, ...uploadedMedias]);
};

const handleSubmit = async () => {
  await onSubmit({
    photos: photos.map(p => p.url),
  });
};
```

**APRÈS**:
```typescript
const [refetchTrigger, setRefetchTrigger] = useState(0);

const handlePhotoCaptureComplete = (mediaIds: string[]) => {
  console.log('✓ Photos uploaded:', mediaIds);
  setRefetchTrigger(prev => prev + 1); // Trigger MediaManager refetch
  setShowPhotoCapture(false);
};

const handleSubmit = async () => {
  // Juste transition de phase, médias déjà en DB
  await onSubmit({ arrivalComplete: true });
};
```

**Réduction**: ~60 lignes → ~15 lignes

**Fichiers**:
- `components/modals/ArrivalModal.tsx`

### P7: Simplifier RepairModal (10min)

**Identique à ArrivalModal**:
- Retirer upload logic
- MediaManager fetch DB
- onSubmit() juste transition

**Fichiers**:
- `components/modals/RepairModal.tsx`

### P8: Simplifier DiagnosticModal (10min)

**Fichiers**:
- `components/modals/DiagnosticModal.tsx`

### P9: Simplifier FinalizationModal (10min)

**Fichiers**:
- `components/modals/FinalizationModal.tsx`

### P10: Console Révision (30min) - BONUS

**Features**:
- Dashboard comptable → Incident → Onglet "Médias"
- Liste tous les médias par phase
- Edit label, display_order
- Soft delete / restore
- Preview vidéos/photos
- Réorganiser par drag & drop

**Fichiers**:
- `components/accounting/MediaReviewPanel.tsx` (NOUVEAU)
- Intégrer dans `app/dashboard/accounting/intervention/[id]/page.tsx`

## Tests de validation

### Test 1: Upload immédiat ArrivalModal
1. Login tech → Accepter incident
2. ArrivalModal → Prendre 4 photos
3. **Vérifier console**: Logs upload immédiat
4. **Vérifier DB**: `SELECT * FROM media_asset WHERE incident_id=...`
5. Fermer PhotoCapture → Voir MediaManager
6. **Vérifier**: Médias affichés depuis DB
7. Clic "Soumettre" → Phase transition sans data

### Test 2: Soft delete + Undo
1. MediaManager → Delete une photo
2. **Vérifier DB**: `deleted_at` NOT NULL
3. **Vérifier UI**: Photo disparaît
4. Clic "Undo" (si < 5min)
5. **Vérifier DB**: `deleted_at` = NULL
6. **Vérifier UI**: Photo réapparaît

### Test 3: Refresh pendant workflow
1. Prendre 2 photos arrivée
2. **Refresh page** (F5)
3. Recharger ArrivalModal
4. **Vérifier**: 2 photos toujours affichées (depuis DB)
5. Prendre 2 photos de plus
6. **Vérifier**: Total 4 photos

### Test 4: Console révision
1. Login comptable
2. Dashboard → Incident
3. Onglet "Médias"
4. **Vérifier**: Tous médias groupés par phase
5. Edit label "Photo VIN" → "Numéro VIN"
6. **Vérifier DB**: Label updated
7. Drag & drop réordre
8. **Vérifier DB**: display_order updated

### Test 5: Offline queue (existant)
1. Disable network
2. Prendre photos
3. **Vérifier**: Queued in IndexedDB
4. Enable network
5. **Vérifier**: Auto-upload + DB save

## Métriques de succès

### Complexité code

**Avant**:
- ArrivalModal: 250 lignes (upload logic ~60 lignes)
- RepairModal: 300 lignes (upload logic ~80 lignes)
- DiagnosticModal: 280 lignes (upload logic ~60 lignes)
- FinalizationModal: 220 lignes (upload logic ~50 lignes)
- **Total upload logic**: ~250 lignes dupliquées

**Après**:
- ArrivalModal: 190 lignes (-60)
- RepairModal: 220 lignes (-80)
- DiagnosticModal: 220 lignes (-60)
- FinalizationModal: 170 lignes (-50)
- **Total upload logic**: 0 lignes (dans PhotoCapture/VideoRecorder)

### Bugs timing

**Avant**: 
- ❌ 4 bugs cleanup vs async
- ❌ État local fragile
- ❌ Perte si refresh

**Après**:
- ✅ 0 bugs timing
- ✅ DB source of truth
- ✅ Refresh-safe

### UX

**Avant**:
- User attend 2-5s à la soumission
- Risque perte si crash pendant upload
- Pas d'undo delete

**Après**:
- Upload immédiat (feedback instant)
- Soumission instantanée (déjà en DB)
- Undo delete < 5min
- Console révision pour corrections

## Risques et mitigations

### Risque 1: Médias orphelins en DB

**Scénario**: User prend photo puis cancel workflow

**Mitigation**:
- Soft delete automatique si incident canceled
- Cleanup job périodique (7 jours)
- `WHERE deleted_at < NOW() - 7 days`

### Risque 2: Upload lent (réseau 3G)

**Scénario**: Upload prend 10-20s, user attend

**Mitigation**:
- Offline queue (déjà existant)
- Progress bar visible
- Option "Continuer en arrière-plan"
- Notification quand upload terminé

### Risque 3: Conflit concurrence

**Scénario**: Comptable et tech modifient même média

**Mitigation**:
- Timestamp `updated_at`
- Conflit résolution: last-write-wins
- Notification si conflict détecté

### Risque 4: Migration données existantes

**Scénario**: Médias déjà en DB sans phase/label

**Mitigation**:
```sql
-- Migration SET default values
UPDATE media_asset 
SET phase = 'unknown', 
    label = filename 
WHERE phase IS NULL;
```

## Timeline estimée

**Total: 2h 30min**

- P1: Schema (10min) ✓
- P2: API Routes (15min) ✓
- P3: MediaManager v2 (30min) ✓
- P4: PhotoCapture v2 (20min) ✓
- P5: VideoRecorder v2 (20min) ✓
- P6-P9: Simplifier modals (40min) ✓
- P10: Console révision (30min) ✓ BONUS
- Tests (15min) ✓

## Ordre d'implémentation

1. **Schema + Migration** (fondation)
2. **API Routes** (backend ready)
3. **PhotoCapture v2** (upload immédiat)
4. **MediaManager v2** (fetch DB)
5. **ArrivalModal** (test complet)
6. **Tests validation**
7. **Autres modals** (répéter pattern)
8. **VideoRecorder v2**
9. **Console révision** (bonus)

## Rollback plan

Si problème critique:
1. Revert migration (drop colonnes)
2. Revert composants (git)
3. Vieux flow reste fonctionnel (state local)

**Safe**: Pas de breaking changes, juste évolution

## Documentation

**Fichiers à créer**:
- `MEDIA_UPLOAD_KISS_ARCHITECTURE.md` - Architecture expliquée
- `API_MEDIA_ROUTES.md` - Documentation endpoints
- `MEDIA_SOFT_DELETE_GUIDE.md` - Guide soft delete
- Session summary dans project_rules

## Conversation Starters post-refactor

- "Teste le flow upload immédiat ArrivalModal"
- "Vérifie soft delete + undo MediaManager"
- "Teste refresh pendant workflow"
- "Implémente console révision médias"
- "Ajoute drag & drop réorganisation"
- "Optimise upload parallèle (au lieu de séquentiel)"
- "Ajoute compression vidéo before upload"
