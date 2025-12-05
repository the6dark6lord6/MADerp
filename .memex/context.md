# MAD Services - Système de Gestion d'Interventions Mobiles

## Session 2025-11-21 - Features + Fixes + Architecture

**Accomplissements Session 2025-11-21**:
- ✅ Address Autocomplete Mapbox (USA/Canada detection)
- ✅ Media timing bugs TOUS résolus (PhotoCapture, VideoRecorder)
- ✅ Database consolidée (1 seule DB: mad_crm.db)
- ✅ Recycle Bin / Soft Delete complet
- ✅ Master Cleanup fonctionnel
- ✅ Cohérence DB/API/UI 100%
- ✅ 17 API routes corrigées (deleted_at filtering)
- ✅ DB vs Storage architecture clarifiée

---

## 🗄️ ARCHITECTURE DATABASE CONSOLIDÉE

### ⚠️ RÈGLE CRITIQUE: Une Seule Database

**Configuration Unique**:
```typescript
// lib/db.ts
const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

// .env.local
DATABASE_URL=file:.data/mad_crm.db
```

**Tous les composants utilisent**: `import { db } from '@/lib/db'`

**Fichier DB**: `.data/mad_crm.db` ✅ UNIQUE
- Tech dashboard ✅
- Dispatcher dashboard ✅
- Comptabilité dashboard ✅
- Super Admin ✅
- Tous les APIs ✅
- Tous les scripts ✅

**❌ NE JAMAIS**:
- Créer connexion DB séparée
- Utiliser chemin hardcodé différent
- Avoir multiples fichiers .db

**Scripts**: Toujours utiliser `mad_crm.db`:
```typescript
const dbPath = resolve(process.cwd(), '.data', 'mad_crm.db');
```

---

## 📦 DATABASE vs FILE STORAGE (Séparation Critique)

### Concept Clé

**Database ≠ File Storage**

**Database** (mad_crm.db - 476 KB):
- Métadonnées seulement
- Queries rapides
- Pas de blobs
- Optimisé pour recherche

**File Storage** (.data/media-assets/ - 15+ MB):
- Fichiers physiques (photos .jpg, vidéos .mp4)
- Organisés par incident
- Pas de queries
- Optimisé pour lecture/écriture

### Architecture Actuelle (CORRECTE ✅)

```
Upload:
  Blob → API → 
    ├─ 1. Écrire fichier: .data/media-assets/{incidentId}/{mediaId}.jpg
    └─ 2. Sauver metadata DB: media_asset (url, size, gps, label)

Retrieval:
  GET /api/media/{id} →
    ├─ 1. Lire DB: Trouver storage_path
    └─ 2. Stream fichier depuis disque
```

### Schema media_asset

**Colonnes (18)**:
```typescript
id, incidentId, techId
type, category
filename, mimeType
storagePath  ← Chemin fichier disque
url  ← URL API pour servir
sizeBytes
metadata (JSON)
uploadedAt

// KISS Refactor
deletedAt, phase, label, displayOrder
reviewedBy, reviewedAt
```

**❌ NE JAMAIS stocker blobs en DB**:
- Pas de colonne BLOB
- Pas de base64 strings
- Toujours fichier externe + référence

---

## ♻️ SOFT DELETE / RECYCLE BIN ARCHITECTURE

### Colonnes Soft Delete

**Tables avec deleted_at**:
```typescript
incident.deletedAt
media_asset.deletedAt
user.deletedAt
invoice.deletedAt
```

**Null** = Actif  
**Timestamp** = Supprimé (récupérable)

### Filesystem Trash Structure

```
.data/
  ├─ media-assets/  ← Fichiers actifs
  │   └─ {incidentId}/
  └─ trash/  ← Corbeille
      ├─ incidents/
      │   └─ {incidentId}/  ← Médias incidents supprimés
      └─ orphaned/  ← Fichiers sans metadata DB
```

### Pattern Soft Delete

**Supprimer incident**:
```typescript
// 1. Update DB
await db.update(incident)
  .set({ deletedAt: new Date() })
  .where(eq(incident.id, incidentId));

// 2. Update médias liés
await db.update(mediaAsset)
  .set({ deletedAt: new Date() })
  .where(eq(mediaAsset.incidentId, incidentId));

// 3. Déplacer fichiers
await fs.rename(
  `.data/media-assets/${incidentId}`,
  `.data/trash/incidents/${incidentId}`
);
```

**Restore incident**:
```typescript
// 1. Update DB
await db.update(incident)
  .set({ deletedAt: null })
  .where(eq(incident.id, incidentId));

// 2. Restaurer fichiers
await fs.rename(
  `.data/trash/incidents/${incidentId}`,
  `.data/media-assets/${incidentId}`
);
```

**Purge définitive** (super admin only):
```typescript
// 1. Supprimer fichiers
await fs.rm(`.data/trash/incidents/${incidentId}`, { recursive: true });

// 2. Hard delete DB
await db.delete(incident).where(eq(incident.id, incidentId));
```

---

## 🔍 PATTERN: Queries Doivent Filtrer deleted_at

### Règle Stricte

**TOUTE query qui lit incidents DOIT filtrer deleted_at**

**Pattern Standard**:
```typescript
import { sql, and } from 'drizzle-orm';

// Single incident
db.select().from(incident)
  .where(and(
    eq(incident.id, incidentId),
    sql`${incident.deletedAt} IS NULL`
  ))

// List incidents
db.select().from(incident)
  .where(and(
    existingConditions,
    sql`${incident.deletedAt} IS NULL`
  ))
```

**Helpers disponibles**:
```typescript
import { activeIncidents, activeMedia, activeUsers } from '@/lib/db/soft-delete-helpers';

db.select().from(incident)
  .where(activeIncidents())
```

**Fichiers corrigés** (13):
- tech/interventions
- dispatcher/incidents
- map/live-incidents
- dashboard/stats
- accounting/queue
- accounting/invoice/create
- accounting/invoice/preview
- incidents/[id]
- incidents/[id]/report
- dispatcher/incidents/[id]/cancel
- dispatcher/incidents/[id]/assign
- accounting/intervention/[id]
- intervention/[id]/proposal

---

## 🐛 BUG RÉSOLU: incident.state n'existe pas

### Problème

**Schema DB a**:
```typescript
incident.status  ✅ ('created', 'assigned', 'in_progress', 'completed', 'cancelled')
```

**PAS de colonne `incident.state`** ❌

### Solution

**Toujours utiliser**:
```typescript
// ✅ CORRECT
status: incident.status

// ❌ INCORRECT
state: incident.state  // Colonne n'existe pas!
```

**Fichiers corrigés**:
- app/api/super-admin/incidents/route.ts
- app/api/super-admin/recycle-bin/route.ts
- components/super-admin/MasterCleanup.tsx

---

## 📸 PATTERN: Media Capture + Upload Async (RÉSOLU)

### Règle: Pas de cleanup() dans handleSubmit

**PhotoCapture/VideoRecorder**:
```typescript
// ✅ CORRECT
const handleSubmit = () => {
  onComplete(data);
  // PAS de cleanup() ici car onComplete est async
  // cleanup() sera appelé automatiquement au unmount
};

useEffect(() => {
  return () => cleanup();
}, [cleanup]);
```

**Modals Parents**:
```typescript
// ✅ CORRECT - TOUJOURS finally
const handleCaptureComplete = async (data) => {
  console.log('📸/🎥 Starting upload');
  setUploading(true);
  try {
    await uploadMedia(data, {...});
    console.log('✓ Uploaded');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    setUploading(false);
    setShowCapture(false);  // ✅ Dans finally!
  }
};
```

**Fichiers appliqués**:
- components/media/PhotoCapture.tsx
- components/media/VideoRecorder.tsx
- components/modals/ArrivalModal.tsx
- components/modals/RepairModal.tsx
- components/modals/DiagnosticModal.tsx
- components/modals/FinalizationModal.tsx

---

## 🗺️ ADDRESS AUTOCOMPLETE MAPBOX

### Feature

**Component**: `components/dispatcher/AddressAutocomplete.tsx`

**Intégration**: `CreateIncidentModal.tsx` → Étape Localisation

**Features**:
- Suggestions temps réel (debounce 300ms)
- Détection automatique USA/Canada
- GPS retourné avec sélection
- Navigation clavier (↓/↑/Enter/Escape)
- Max 5 résultats

### Détection Géographique

**Pattern**:
```typescript
const detectCountry = (address: string): 'USA' | 'CA' | 'auto' => {
  const canadianCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
  const usaCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|...)\b/i;
  
  const hasCan = canadianCodes.test(address);
  const hasUSA = usaCodes.test(address);
  
  if (hasUSA && !hasCan) return 'USA';
  if (hasCan) return 'CA';
  return 'auto';
};

// Mapbox params
if (country === 'CA') params.set('country', 'CA');
if (country === 'USA') params.set('country', 'US');
// Si 'auto', pas de restriction pays
```

**Tests validés**:
- Val-d'Or, QC → 48.10°N, -77.79°W (Canada) ✅
- Miami, FL → 25.77°N, -80.19°W (Floride, USA) ✅
- Austin, TX → 30.27°N, -97.74°W (Texas, USA) ✅

---

## 🧹 MASTER CLEANUP (Super Admin)

### Routes

**Page**: `/super-admin`
- Grid cartes outils
- DevModeToggle ✅
- SuperAdminConsole ✅
- Navigation RoleTabs ✅

**Carte Cleanup**: `/super-admin/cleanup`
- Supprimer incident individuel
- Supprimer incidents test
- Delete all (code "DELETE_ALL")
- Nettoyer orphelins

**Carte Corbeille**: `/super-admin/recycle-bin`
- 3 onglets (Incidents/Médias/Users)
- Restore (récupération)
- Purge définitive
- Vider corbeille (code "EMPTY_TRASH")

### Sécurité

**Role check**: `superadmin` seulement  
**Confirmations**:
- 1 popup: Actions simples
- Code + 2 popups: DELETE_ALL, EMPTY_TRASH

**Logging**: Toutes actions loggées

---

## 📋 SCRIPTS UTILITAIRES

### Database Management

**Consolidation DB**:
```bash
npm exec tsx scripts/compare-db-schemas.ts  # Compare 2 DB
npm exec tsx scripts/sync-mad-crm-schema.ts  # Sync schema
npm exec tsx scripts/backup-schema.ts  # Backup structure
```

**Vérification**:
```bash
npm exec tsx scripts/check-media-table.ts  # Vérifier media_asset
npm exec tsx scripts/list-tables.ts  # Lister tables
npm exec tsx scripts/count-incidents.ts  # Compter incidents
npm exec tsx scripts/check-constraints.ts  # Voir contraintes
```

**Audit**:
```bash
npm exec tsx scripts/audit-db-coherence.ts  # Audit complet
npm exec tsx scripts/compare-schema-vs-db.ts  # Schema vs DB
```

**Soft Delete**:
```bash
npm exec tsx scripts/add-soft-delete-columns.ts  # Ajouter deleted_at
```

**Tous les scripts utilisent**: `mad_crm.db` (pas local.db)

---

## 🎓 DB 101 - Concepts Clés

### Vocabulaire

**SCHEMA (Structure)** - GARDÉ par Delete All:
- **Database**: Fichier conteneur (.db)
- **Table**: Collection de données
- **Column**: Attribut/champ (vertical)
- **Index**: Accélérateur recherche
- **Constraint**: Règle (NOT NULL, PRIMARY KEY)

**DATA (Contenu)** - SUPPRIMÉ par Delete All:
- **Row/Record**: Ligne de données (horizontal)
- **Entry**: Synonyme de row
- **Field**: Valeur spécifique (intersection row/column)

### Commandes SQL

**DDL** (Data Definition Language) - Modifie STRUCTURE:
```sql
CREATE TABLE  -- Créer table
ALTER TABLE   -- Modifier structure
DROP TABLE    -- Supprimer table
```

**DML** (Data Manipulation Language) - Modifie DONNÉES:
```sql
INSERT  -- Ajouter rows
UPDATE  -- Modifier rows
DELETE  -- Supprimer rows  ← Delete All utilise ça
SELECT  -- Lire rows
```

### Delete All = DML

**Type**: Data Manipulation Language

**Supprime**: Toutes les ROWS (données)

**GARDE**: 
- Toutes les TABLES (structure)
- Toutes les COLUMNS
- Tous les INDEXES
- Toutes les CONSTRAINTS

**Après Delete All**:
- ✅ Serveur fonctionne immédiatement
- ✅ Peut créer incidents directement
- ❌ Pas besoin migrations
- ❌ Pas besoin restart

---

## 🔧 PATTERN: Soft Delete Implementation

### Database Schema

**Colonnes requises**:
```typescript
deletedAt: integer('deleted_at', { mode: 'timestamp' })
```

**Tables implémentées**:
- incident.deletedAt ✅
- media_asset.deletedAt ✅
- user.deletedAt ✅
- invoice.deletedAt ✅

### API Pattern DELETE → Soft Delete

**❌ AVANT (Hard Delete)**:
```typescript
await db.delete(incident).where(eq(incident.id, id));
```

**✅ APRÈS (Soft Delete)**:
```typescript
// Update deleted_at
await db.update(incident)
  .set({ deletedAt: new Date() })
  .where(eq(incident.id, id));

// Déplacer fichiers vers trash
await fs.rename(
  `.data/media-assets/${id}`,
  `.data/trash/incidents/${id}`
);
```

### API Pattern RESTORE

```typescript
// Update DB
await db.update(incident)
  .set({ deletedAt: null })
  .where(eq(incident.id, id));

// Restaurer fichiers
await fs.rename(
  `.data/trash/incidents/${id}`,
  `.data/media-assets/${id}`
);
```

### API Pattern PURGE (Hard Delete Final)

```typescript
// Supprimer fichiers
await fs.rm(`.data/trash/incidents/${id}`, { recursive: true });

// Hard delete DB
await db.delete(incident).where(eq(incident.id, id));
```

---

## 🔍 PATTERN: Query Filtering Mandatory

### Règle Critique: Filtrer deleted_at PARTOUT

**TOUTE query qui lit incidents/users/media DOIT filtrer deleted_at**

**Pattern Standard**:
```typescript
import { sql, and } from 'drizzle-orm';

// Liste incidents
db.select().from(incident)
  .where(sql`${incident.deletedAt} IS NULL`)

// Avec conditions existantes
db.select().from(incident)
  .where(and(
    existingConditions,
    sql`${incident.deletedAt} IS NULL`
  ))

// Lookup single
db.select().from(incident)
  .where(and(
    eq(incident.id, incidentId),
    sql`${incident.deletedAt} IS NULL`
  ))
```

**Helper Functions** (optionnel):
```typescript
import { activeIncidents, activeMedia, activeUsers } from '@/lib/db/soft-delete-helpers';

db.select().from(incident)
  .where(activeIncidents())
```

**Files Appliqués** (13 APIs):
- tech/interventions/route.ts
- dispatcher/incidents/route.ts
- map/live-incidents/route.ts
- dashboard/stats/route.ts
- accounting/queue/route.ts
- accounting/invoice/create/route.ts
- accounting/invoice/preview/route.ts
- accounting/intervention/[id]/route.ts
- incidents/[id]/route.ts
- incidents/[id]/report/route.ts
- dispatcher/incidents/[id]/cancel/route.ts
- dispatcher/incidents/[id]/assign/route.ts
- intervention/[id]/proposal/route.ts

**Exception**: APIs recycle-bin et cleanup filtrent `IS NOT NULL` pour voir corbeille

---

## 🚫 ANTI-PATTERN: incident.state (Colonne Fantôme)

### Problème Découvert

**Schema DB a seulement**:
```typescript
incident.status  ✅ Colonne existante
```

**Colonne `incident.state` N'EXISTE PAS** ❌

### Toujours Utiliser

```typescript
// ✅ CORRECT
status: incident.status
where(eq(incident.status, 'completed'))

// ❌ INCORRECT
state: incident.state  // Retourne undefined!
```

**Fichiers corrigés**:
- app/api/super-admin/incidents/route.ts
- app/api/super-admin/recycle-bin/route.ts
- components/super-admin/MasterCleanup.tsx
- components/super-admin/RecycleBin.tsx

---

## 🎬 PATTERN: PhotoCapture/VideoRecorder Cleanup

### Composants Capture (PhotoCapture, VideoRecorder)

**❌ MAUVAIS**:
```typescript
const handleSubmit = () => {
  onComplete(data);
  cleanup();  // Fermeture immédiate avant async!
};
```

**✅ CORRECT**:
```typescript
const handleSubmit = () => {
  onComplete(data);
  // PAS de cleanup() ici car onComplete est async
  // Parent gère fermeture via setShowCapture(false)
};

// cleanup() automatique au unmount
useEffect(() => {
  return () => cleanup();
}, [cleanup]);
```

### Modals Parents (Arrival, Repair, Diagnostic, Finalization)

**❌ MAUVAIS**:
```typescript
try {
  await upload();
  setShowCapture(false);
} catch (error) {
  setShowCapture(false);  // Dupliqué
}
```

**✅ CORRECT**:
```typescript
console.log('📸/🎥 Starting upload');
setUploading(true);
try {
  await uploadMedia(data, {...});
  console.log('✓ Uploaded');
} catch (error) {
  console.error('❌ Error:', error);
} finally {
  setUploading(false);
  setShowCapture(false);  // ✅ TOUJOURS dans finally!
}
```

**Logging Pattern**:
```typescript
console.log('📸 ArrivalModal: Starting upload of 4 photos');
console.log('📤 Uploading photo: VIN');
console.log('✓ Photo uploaded: /api/media/abc123');
console.log('❌ Error uploading:', error);
```

---

## 🗺️ ADDRESS AUTOCOMPLETE - Détection USA/Canada

### Pattern Détection Intelligente

**Regex Codes**:
```typescript
const canadianCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
const usaCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|...tous les états)\b/i;

const hasCan = canadianCodes.test(address);
const hasUSA = usaCodes.test(address);

// USA seulement si code USA présent ET pas de code canadien
const isUSA = hasUSA && !hasCan;
```

**Mapbox Query**:
```typescript
const params = new URLSearchParams({
  access_token: token,
  proximity: '-79.0219,48.2426',  // Priorise Abitibi
  types: 'address,place',
  limit: '5',
  autocomplete: 'true',
});

// Restriction conditionnelle
if (country === 'CA') params.set('country', 'CA');
else if (country === 'USA') params.set('country', 'US');
// Si 'auto', pas de restriction
```

**Component**: `AddressAutocomplete.tsx`
```typescript
<AddressAutocomplete
  value={address}
  onChange={setAddress}
  onSelect={(address, coordinates) => {
    setAddress(address);
    setGPS(coordinates);
  }}
/>
```

---

## 🏗️ SUPER ADMIN NAVIGATION

### Structure

**Page Principale**: `/super-admin`
```
├─ RoleTabs (onglets navigation globale)
├─ DevModeToggle (toggle debug buttons)
├─ Grid Cartes Outils:
│   ├─ 🧹 Master Cleanup (rouge) → /super-admin/cleanup
│   ├─ ♻️ Corbeille (bleu) → /super-admin/recycle-bin
│   ├─ 📍 Points de Service (bleu) → /super-admin/service-points
│   └─ 🔧 Types Intervention (gris, disabled)
└─ SuperAdminConsole (gestion users)
```

**Pages Secondaires**:
- `/super-admin/cleanup` - RoleTabs + Bouton retour + Interface cleanup
- `/super-admin/recycle-bin` - RoleTabs + Bouton retour + Interface corbeille

**Pattern Bouton Retour**:
```tsx
<Link href="/super-admin" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-lg hover:bg-slate-200">
  <ArrowLeftIcon />
  <span>Retour Super Admin</span>
</Link>
```

---

## 📊 OFFLINE CAPABILITIES (Déjà Implémenté)

### IndexedDB Queue

**Location**: `lib/services/media-upload.ts`

**Features existantes**:
```typescript
// Si upload échoue (offline)
catch (error) {
  await queueForOfflineSync(file, options);
  // Stocké dans IndexedDB browser
}

// Quand online revient
processOfflineQueue();
// Réessaie tous les uploads queued
```

**Structure IndexedDB**:
```typescript
{
  id: string,
  file: Blob,
  options: MediaUploadOptions,
  queuedAt: Date,
  retryCount: number
}
```

**Database**: `mad_crm_offline`  
**Store**: `offline_media`

**Auto-retry**: Max 5 tentatives puis abandon

---

## 🎯 ARCHITECTURE FUTURE: Cloud Storage

### Prévu pour Sprint Suivant

**Provider Recommandé**: Cloudflare R2

**Pourquoi R2**:
- Gratuit jusqu'à 10 GB
- $0 egress (bandwidth gratuit!)
- Compatible S3 API
- CDN intégré

**Abstraction Prévue**:
```typescript
interface StorageAdapter {
  upload(file: Blob, path: string): Promise<string>;
  download(url: string): Promise<Blob>;
  delete(url: string): Promise<void>;
  moveToTrash(url: string): Promise<string>;
}

// Implémentations
class LocalStorageAdapter implements StorageAdapter {...}
class CloudflareR2Adapter implements StorageAdapter {...}
```

**Configuration Switch**:
```bash
# Dev
STORAGE_PROVIDER=local

# Prod
STORAGE_PROVIDER=r2
R2_BUCKET=mad-crm-media
```

**Plan Complet**: `plans/2025-11-21_media-upload-kiss-refactor/plan.md`

---

## 📝 CONVENTIONS IMPORTANTES

### Naming DB Columns

**Database**: snake_case
```sql
client_company
onsite_contact_name
deleted_at
```

**TypeScript (Drizzle)**: camelCase
```typescript
clientCompany
onsiteContactName
deletedAt
```

**Drizzle fait mapping automatique** ✅

### API Body → DB Mapping

**Pattern**:
```typescript
// API reçoit (UI naming)
{ companyName, description }

// API transforme (DB naming)
{
  clientCompany: payload.companyName,
  problemNature: payload.description
}
```

**Fichiers**: `app/api/dispatcher/incidents/route.ts`

---

## 🔒 SÉCURITÉ & PERMISSIONS

### Super Admin Features

**Role Check Pattern**:
```typescript
const session = await requireSession(request);
if (session.user.role !== 'superadmin') {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}
```

**Confirmation Codes**:
- `DELETE_ALL` - Supprimer tous incidents
- `EMPTY_TRASH` - Vider corbeille
- `PURGE_FOREVER` - Futur (si nécessaire)

**Multi-Confirmations**:
- Actions simples: 1 popup
- Actions dangereuses: Code + 2 popups

---

## 📂 STRUCTURE FICHIERS .data/

```
.data/
  ├─ mad_crm.db (476 KB)  ← UNIQUE DATABASE
  ├─ mad_crm-schema-backup.sql  ← Backup structure
  ├─ media-assets/  ← Fichiers actifs
  │   └─ {incidentId}/
  │       ├─ {mediaId}.jpg
  │       └─ {mediaId}.mp4
  └─ trash/  ← Corbeille
      ├─ incidents/
      │   └─ {incidentId}/  ← Médias incidents supprimés
      └─ orphaned/  ← Fichiers sans metadata DB
```

**Ne JAMAIS** créer:
- ❌ local.db
- ❌ test.db
- ❌ production.db
- ❌ Autre fichier DB

---

## 🧪 TESTS CRITIQUES

### Test 1: Upload Médias
```
1. ArrivalModal → Prendre 4 photos
2. Clic "Utiliser ces photos"
3. ✅ Pas de "flash" pendant upload
4. ✅ Console: 📸 → 📤 → ✓
5. ✅ Photos affichées dans MediaManager
6. ✅ Pas d'erreur 500
```

### Test 2: Soft Delete + Restore
```
1. Master Cleanup → Delete incident
2. ✅ Dashboard tech: Incident disparu
3. ✅ Carte: Pin disparu
4. Recycle Bin → Restore
5. ✅ Dashboard tech: Incident réapparaît
6. ✅ Médias fonctionnent
```

### Test 3: Address Autocomplete
```
1. CreateIncidentModal → Localisation
2. Taper "Val"
3. ✅ Suggestions apparaissent
4. Sélectionner "Val-d'Or, QC"
5. ✅ GPS auto-rempli: 48.10, -77.79
```

### Test 4: Cohérence Dashboards
```
1. Delete incident via Master Cleanup
2. ✅ Tech dashboard: Pas visible
3. ✅ Dispatcher: Pas visible
4. ✅ Comptabilité queue: Pas visible
5. ✅ Carte: Pas visible
6. ✅ Stats: Count diminué
```

---

## 🗂️ FICHIERS CLÉS

### Database
- `db/schema.ts` - Définitions tables (29 tables)
- `lib/db.ts` - Connexion unique (mad_crm.db)
- `lib/db/soft-delete-helpers.ts` - Helpers queries

### Media Capture
- `components/media/PhotoCapture.tsx` - Pas cleanup dans submit
- `components/media/VideoRecorder.tsx` - Pas cleanup dans submit
- `lib/services/media-upload.ts` - Upload + offline queue

### Super Admin
- `app/super-admin/page.tsx` - Dashboard principal
- `app/super-admin/cleanup/page.tsx` - Master cleanup
- `app/super-admin/recycle-bin/page.tsx` - Corbeille
- `components/super-admin/MasterCleanup.tsx` - Interface cleanup
- `components/super-admin/RecycleBin.tsx` - Interface corbeille

### APIs Critiques
- `app/api/media/upload/route.ts` - Upload médias (displayOrder requis)
- `app/api/super-admin/cleanup/route.ts` - Soft delete incidents
- `app/api/super-admin/recycle-bin/route.ts` - Restore/Purge
- 13 APIs filtrées pour deleted_at

---

## 💡 Conversation Starters

- "Teste le flow E2E complet avec autocomplete, photos et soft delete"
- "Implémente Cloud Storage Cloudflare R2"
- "Améliore offline sync UI avec status indicator"
- "Crée auto-purge corbeille > 30 jours"
- "Ajoute détection fichiers orphelins"
- "Setup tests automatisés pour cohérence DB/API"
- "Implémente compression vidéo avant upload"
- "Crée PWA manifest pour offline-first"
- "Ajoute drag & drop réorganisation médias (displayOrder)"
- "Console révision médias pour comptabilité"