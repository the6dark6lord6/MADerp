# Master Cleanup Feature

**Date**: 2025-11-21  
**Access**: Super Admin ONLY  
**Status**: ✅ Implémenté

## Vue d'ensemble

Interface de nettoyage master pour super admin permettant de:
- Supprimer des incidents individuels
- Supprimer tous les incidents de test
- Supprimer tous les incidents (DANGER)
- Nettoyer les médias orphelins

## Accès

**URL**: http://localhost:3000/dashboard/super-admin/cleanup

**Restriction**: 
- Role `superadmin` requis
- 403 Forbidden pour tous les autres rôles

## Fonctionnalités

### 1. Supprimer un incident individuel

**Action**: Bouton 🗑️ sur chaque incident

**Supprime**:
- L'incident
- Tous les événements (incident_event, incident_feed_entry)
- Tous les médias (photos, vidéos)
- Toutes les propositions (incident_proposal)
- Tous les cycles diagnostic/réparation
- Toutes les factures et billing_snooze_logs
- Tous les GPS tracks et punch clocks
- Tous les deliverables et approvals

**Confirmation**: 1 popup

**API**: `POST /api/super-admin/cleanup`
```json
{
  "action": "delete-incident",
  "incidentId": "abc123"
}
```

### 2. Supprimer incidents de test

**Action**: Bouton "🧹 Supprimer incidents de test"

**Supprime**: Tous les incidents où `isTestData = true`

**Confirmation**: 1 popup

**Usage**: Nettoyer rapidement les données de test

**API**: `POST /api/super-admin/cleanup`
```json
{
  "action": "delete-test-data"
}
```

### 3. Nettoyer médias orphelins

**Action**: Bouton "📎 Nettoyer médias orphelins"

**Supprime**: Tous les médias dont `incidentId` ne correspond à aucun incident

**Confirmation**: 1 popup

**Usage**: Cleanup après suppressions manuelles en DB

**API**: `POST /api/super-admin/cleanup`
```json
{
  "action": "delete-orphaned-media"
}
```

### 4. DANGER ZONE - Supprimer TOUT

**Action**: Section "☢️ DANGER ZONE"

**Supprime**: 
- TOUS les incidents (test ET production)
- TOUTES les données liées

**Confirmation**:
1. Taper "DELETE_ALL" dans le champ
2. Popup "DANGER - Supprimer TOUS..."
3. Popup "Êtes-vous ABSOLUMENT sûr?"

**Usage**: Reset complet de la DB (dev seulement!)

**API**: `POST /api/super-admin/cleanup`
```json
{
  "action": "delete-all-incidents",
  "confirmCode": "DELETE_ALL"
}
```

## Architecture

### API Routes

#### POST /api/super-admin/cleanup
**Fichier**: `app/api/super-admin/cleanup/route.ts`

**Actions**:
- `delete-incident` - Supprimer 1 incident
- `delete-test-data` - Supprimer incidents test
- `delete-all-incidents` - Supprimer tous (code requis)
- `delete-orphaned-media` - Nettoyer médias

**Sécurité**:
- Vérifie session
- Vérifie role = 'superadmin'
- Code confirmation pour actions dangereuses

**Cascade Delete**:
```typescript
async function deleteIncidentCascade(incidentId: string) {
  // Order matters (foreign keys)
  1. Billing (invoices, snooze logs, responsibility chain)
  2. Workflow (iterations, cycles, fault determination)
  3. Media and deliverables
  4. Requests and approvals
  5. Tracking (GPS, punch clocks, proposals)
  6. Feed and events
  7. Incident itself
}
```

#### GET /api/super-admin/incidents
**Fichier**: `app/api/super-admin/incidents/route.ts`

**Retourne**:
```json
{
  "success": true,
  "incidents": [
    {
      "id": "abc123",
      "clientCompany": "Test Inc",
      "state": "PENDING_ACCEPTANCE",
      "createdAt": "2025-11-21T...",
      "isTestData": true
    }
  ],
  "count": 42
}
```

**Limite**: 500 derniers incidents

### UI Component

**Fichier**: `components/super-admin/MasterCleanup.tsx`

**Sections**:
1. Header avec warning
2. Stats (total, test, prod)
3. Actions rapides
4. Liste incidents avec delete button
5. Danger Zone (collapsible)

**États**:
- `incidents[]` - Liste des incidents
- `loading` - Chargement en cours
- `confirmCode` - Code pour DELETE_ALL
- `showDangerZone` - Afficher section danger

### Page

**Fichier**: `app/dashboard/super-admin/cleanup/page.tsx`

**Layout**: Container centré max-w-4xl

## Sécurité

### Niveaux de protection

**1. API Level**:
```typescript
const session = await requireSession(request);
if (session.user.role !== 'superadmin') {
  return 403 Forbidden;
}
```

**2. Confirmation codes**:
- `delete-all-incidents` requiert `confirmCode: "DELETE_ALL"`
- Vérifié côté serveur

**3. Multiple confirmations**:
- 1 popup pour actions simples
- 2 popups + code pour DELETE_ALL

### Logging

Toutes les actions loggées:
```typescript
console.log(`🧹 Cleanup action: ${action} by ${session.user.email}`);
console.log(`  🗑️ Deleting incident ${incidentId} with cascade...`);
console.log(`  ✓ Incident ${incidentId} deleted`);
```

## Usage - Workflow Testing

### Scénario: Test E2E flow puis cleanup

**1. Tester le flow**:
- Créer incident
- Accepter comme tech
- Photos arrivée
- Diagnostic vidéo
- Réparation vidéo + photos
- Finalisation photos

**2. Cleanup**:
- Super admin → http://localhost:3000/dashboard/super-admin/cleanup
- Clic "🧹 Supprimer incidents de test"
- Confirmer
- ✓ Toutes les données de test supprimées

**3. Re-tester**:
- DB propre
- Recommencer flow
- Pas de données polluées

### Scénario: Cleanup après développement

**1. Développement du jour**:
- 20 incidents créés pour tester
- 150 photos/vidéos uploadées
- Données mixtes test/prod

**2. Cleanup sélectif**:
- Supprimer incidents test: 15 incidents
- Nettoyer orphelins: 30 médias
- Garder les 5 incidents prod

**3. Résultat**:
- DB légère
- Seulement données pertinentes
- Facile à naviguer

## Commandes utiles

### Vérifier nombre d'incidents
```bash
npm exec tsx -e "import {db} from './lib/db'; import {incident} from './db/schema'; const r = await db.select().from(incident); console.log('Incidents:', r.length); process.exit();"
```

### Vérifier médias
```bash
ls -R .data/media-assets/ | measure
```

### Backup avant cleanup
```bash
Copy-Item .data\local.db .data\local.db.backup-$(Get-Date -Format yyyyMMddHHmmss)
```

## Tests

### Test 1: Delete single incident
1. Créer incident test
2. Super admin → Cleanup
3. Clic 🗑️ sur incident
4. ✅ Vérifier: Incident disparu
5. ✅ Vérifier: Médias supprimés du disque

### Test 2: Delete test data
1. Créer 3 incidents (2 test, 1 prod)
2. Super admin → Cleanup
3. Clic "Supprimer incidents de test"
4. ✅ Vérifier: 2 test supprimés
5. ✅ Vérifier: 1 prod reste

### Test 3: Delete all (dev only!)
1. Backup DB first!
2. Super admin → Cleanup
3. Danger Zone → Taper "DELETE_ALL"
4. Confirmer 2x
5. ✅ Vérifier: Tous incidents supprimés
6. ✅ Vérifier: Stats = 0

### Test 4: Orphaned media
1. Supprimer incident directement en DB
2. Super admin → Cleanup
3. Clic "Nettoyer médias orphelins"
4. ✅ Vérifier: Médias orphelins supprimés

## Troubleshooting

### Erreur: 403 Forbidden
**Cause**: User pas super admin

**Fix**: 
```sql
UPDATE user SET role = 'superadmin' WHERE email = 'votre@email.com';
```

### Erreur: Foreign key constraint
**Cause**: Ordre de suppression incorrect

**Fix**: Déjà géré dans `deleteIncidentCascade()` avec bon ordre

### Erreur: Invalid confirmation code
**Cause**: Code mal tapé pour DELETE_ALL

**Fix**: Taper exactement "DELETE_ALL" (case sensitive)

## Améliorations futures

### Court terme
- [ ] Filtrer incidents par date
- [ ] Rechercher par clientCompany
- [ ] Export incidents avant delete (JSON backup)

### Long terme
- [ ] Soft delete (deleted_at) au lieu de hard delete
- [ ] Restore deleted incidents (si soft delete)
- [ ] Cleanup scheduler (auto delete test > 30 jours)
- [ ] Audit log des suppressions

## Sécurité Production

**⚠️ IMPORTANT**:

En production:
1. ✅ Garder restriction super admin seulement
2. ✅ Ajouter rate limiting (max 10 deletes/minute)
3. ✅ Logger dans audit trail séparé
4. ✅ Backup automatique avant DELETE_ALL
5. ✅ Désactiver DELETE_ALL en production?

**Configuration recommandée**:
```typescript
// En production
const ALLOW_DELETE_ALL = process.env.NODE_ENV !== 'production';

if (action === 'delete-all-incidents' && !ALLOW_DELETE_ALL) {
  return NextResponse.json(
    { error: 'DELETE_ALL disabled in production' },
    { status: 403 }
  );
}
```

## Conclusion

✅ **Feature complète et sécurisée**

**Bénéfices**:
- Testing plus rapide (cleanup facile)
- DB propre pendant développement
- Pas de données test qui polluent
- Interface sécurisée (multi-confirmation)

**Usage principal**: 
Nettoyer rapidement la DB après tests E2E

🎉 **Ready to use!**
