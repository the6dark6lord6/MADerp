# 🗑️ Reset Database - Guide Complet

## 🎯 Objectif

Repartir à neuf avec une base de données propre, sans aucun placeholder ni test data. Garder seulement le super admin.

---

## ⚠️ ATTENTION

**CE PROCESSUS SUPPRIME TOUTES LES DONNÉES!**

- ✅ Garde: Super admin
- 🗑️ Supprime: TOUT le reste (incidents, factures, users, etc.)

**NE PAS EXÉCUTER EN PRODUCTION sans backup!**

---

## 📋 Processus Complet

### Étape 1: Reset Database

```bash
npm exec tsx scripts/reset-database-clean.ts
```

**Ce qui se passe**:
1. Trouve le super admin
2. Supprime tous les incidents (et cascade delete)
3. Supprime toutes les factures
4. Supprime tous les geofences
5. Supprime tous les service points
6. Supprime tous les intervention types
7. Supprime tous les users (sauf super admin)
8. Nettoie les sessions et accounts

**Durée**: ~5-10 secondes

**Output attendu**:
```
⚠️  WARNING: Ce script va SUPPRIMER TOUTES LES DONNÉES!

Appuyez sur Ctrl+C maintenant pour annuler.
Ou attendez 5 secondes pour confirmer...

🗑️  ========== RESET DATABASE - CLEAN START ==========

🔍 Step 1: Finding super admin...
✅ Super admin trouvé: David Chasse (david@example.com)

🗑️  Step 2: Deleting all incidents...
   ✅ Deleted all incidents

🗑️  Step 3: Deleting all invoices...
   ✅ Deleted all invoices

... (etc.)

✅ ========== RESET COMPLETE ==========

Database nettoyée avec succès!

📊 Ce qui reste:
   ✓ Super Admin: David Chasse
   ✓ Branches (si existantes)

🗑️  Ce qui a été supprimé:
   ✓ Tous les incidents
   ✓ Toutes les factures
   ✓ Tous les users (sauf super admin)
   ... (etc.)
```

---

### Étape 2: Setup Initial Production

```bash
npm exec tsx scripts/setup-initial-prod.ts
```

**Ce qui se passe**:
1. Crée/vérifie la branch principale
2. Crée 3 users essentiels:
   - Tech: `tech@madservices.ca`
   - Dispatcher: `dispatch@madservices.ca`
   - Comptable: `accounting@madservices.ca`
3. Crée 2 service points:
   - Garage Rouyn-Noranda
   - Dépôt Val-d'Or
4. Crée 5 types d'intervention de base

**Durée**: ~2-3 secondes

**Output attendu**:
```
🚀 ========== SETUP INITIAL PRODUCTION ==========

🏢 Step 1: Setting up branch...
   ✅ Branch créée: MAD Services - Rouyn-Noranda

👥 Step 2: Creating essential users...
   ✅ Tech créé: tech@madservices.ca
   ✅ Dispatcher créé: dispatch@madservices.ca
   ✅ Comptable créé: accounting@madservices.ca

📍 Step 3: Creating service points...
   ✅ Service point créé: Garage Rouyn
   ✅ Service point créé: Dépôt Val-d'Or

🔧 Step 4: Creating intervention types...
   ✅ Type créé: Réparation Hydraulique
   ... (etc.)

✅ ========== SETUP COMPLETE ==========

👥 Users créés:
   • tech@madservices.ca (Tech)
   • dispatch@madservices.ca (Dispatcher)
   • accounting@madservices.ca (Comptable)
   • Mot de passe: password123
   ⚠️  CHANGEZ CES MOTS DE PASSE EN PRODUCTION!
```

---

### Étape 3: Vérifier

```bash
# Vérifier les users
npm exec tsx scripts/list-users.ts

# Vérifier les incidents (devrait être vide)
npm exec tsx scripts/check-incidents.ts
```

**Résultat attendu**:
- 4 users total (super admin + 3 nouveaux)
- 0 incidents
- 2 service points
- 5 intervention types

---

## 🔐 Credentials Par Défaut

### Super Admin
- Email: (ton email existant)
- Password: (ton password existant)
- Role: `superadmin`

### Nouveaux Users
```
Tech:
  Email: tech@madservices.ca
  Password: password123
  Role: tech

Dispatcher:
  Email: dispatch@madservices.ca
  Password: password123
  Role: dispatcher

Comptable:
  Email: accounting@madservices.ca
  Password: password123
  Role: accounting
```

**⚠️ IMPORTANT**: Changer ces mots de passe immédiatement!

---

## 🎨 Personnalisation

### Modifier Service Points

Éditer `scripts/setup-initial-prod.ts` ligne ~90:

```typescript
// Changer coordonnées GPS
await db.insert(servicePoint).values({
  name: 'Ton Garage',
  address: 'Ton Adresse Réelle',
  lat: XX.XXXX,  // ← Ton latitude
  lng: -XX.XXXX, // ← Ton longitude
  ...
});
```

### Ajouter Types d'Intervention

Éditer `scripts/setup-initial-prod.ts` ligne ~115:

```typescript
const types = [
  {
    name: 'Ton Type Custom',
    description: 'Description',
    estimatedDurationMinutes: 120,
    laborRateCents: 13500,
  },
  // ... ajouter d'autres types
];
```

### Changer Mots de Passe Par Défaut

Éditer `scripts/setup-initial-prod.ts` ligne ~55:

```typescript
const defaultPassword = 'TON_PASSWORD_SECURE';
```

---

## ✅ Checklist Post-Reset

### Immédiat
- [ ] Reset database exécuté
- [ ] Setup initial exécuté
- [ ] Vérification users OK
- [ ] Login super admin OK
- [ ] Login tech OK
- [ ] Login dispatcher OK
- [ ] Login comptable OK

### Configuration
- [ ] Changer tous les mots de passe
- [ ] Ajuster service points (coordonnées GPS réelles)
- [ ] Vérifier branch info
- [ ] Ajouter types d'intervention spécifiques
- [ ] Configurer emails (si applicable)

### Tests
- [ ] Créer premier incident (dispatcher)
- [ ] Assigner à tech
- [ ] Tech accepte
- [ ] Tech complète intervention
- [ ] Comptable reçoit dans queue
- [ ] Générer facture
- [ ] Marquer comme payée
- [ ] Flow complet fonctionne ✅

---

## 🚨 Troubleshooting

### Erreur "No super admin found"

**Cause**: Aucun user avec role 'superadmin'

**Solution**:
```bash
npm exec tsx scripts/set-superadmin.ts
```

Puis relancer le reset.

---

### Erreur "Foreign key constraint"

**Cause**: Ordre de suppression incorrect

**Solution**: Le script gère normalement les cascade deletes. Si erreur persiste:

```bash
# Option nucléaire (supprime TOUT)
npm exec tsx scripts/reset-database.ts
```

**⚠️ Attention**: Supprime aussi le super admin! À recréer après.

---

### Users pas créés

**Cause**: Erreur lors du setup

**Vérifier**:
```bash
npm exec tsx scripts/list-users.ts
```

**Recréer manuellement**:
```bash
npm exec tsx scripts/create-test-users.ts
```

---

### Service points pas créés

**Vérifier DB**:
```bash
npm exec tsx scripts/check-schema.ts
```

**Recréer**:
```bash
npm exec tsx scripts/seed-service-points.ts
```

---

## 📊 État Final Attendu

### Database
```
Tables avec données:
  ✓ user (4 users)
  ✓ branch (1 branch)
  ✓ servicePoint (2 points)
  ✓ interventionType (5 types)
  ✓ session (sessions actives super admin)
  ✓ account (accounts users)

Tables vides:
  ✓ incident
  ✓ incidentFeedEntry
  ✓ incidentEvent
  ✓ responsibilityChain
  ✓ gpsTrackingPoint
  ✓ geofenceEvent
  ✓ geofence
  ✓ punchClockEvent
  ✓ invoice
  ✓ invoiceLineItem
  ✓ billingSnoozeLog
  ✓ faultDetermination
  ✓ incidentProposal
  ✓ staffShift
```

### UI
```
Dashboard:
  ✓ Login fonctionne (tous les users)
  ✓ Dashboards vides (normal)
  ✓ Pas d'erreurs console
  ✓ Prêt à créer premier incident
```

---

## 🚀 Prochaines Étapes

1. **Changer mots de passe**
   - Login avec chaque user
   - Aller dans settings (futur)
   - Changer password

2. **Personnaliser**
   - Ajuster service points
   - Ajouter intervention types
   - Configurer branch info

3. **Tester flow complet**
   - Créer incident
   - Assigner tech
   - Compléter intervention
   - Générer facture
   - Marquer payée

4. **Production ready**
   - Backup DB
   - Configurer monitoring
   - Setup QuickBooks OAuth
   - Configurer emails

---

## 💡 Notes

### Pourquoi 2 scripts?

**Script 1 (reset)**: Destructif, supprime tout  
**Script 2 (setup)**: Constructif, crée le minimum

**Avantage**: Flexibilité
- Peut reset sans setup (si veux setup custom)
- Peut setup sans reset (si DB déjà clean)
- Séparation des responsabilités

### Pourquoi garder super admin?

- ✅ Évite d'être locked out
- ✅ Peut recréer users si problème
- ✅ Accès admin toujours disponible
- ✅ Audit trail (qui a fait quoi)

### Pourquoi pas de password reset automatique?

- ⚠️ Sécurité: Pas de passwords hardcodés en prod
- ✅ Flexibilité: Chaque déploiement peut avoir ses passwords
- ✅ Audit: Force à changer manuellement (consciemment)

---

## 📚 Scripts Connexes

| Script | Usage |
|--------|-------|
| `reset-database-clean.ts` | Reset complet (garde super admin) |
| `setup-initial-prod.ts` | Setup minimal production |
| `set-superadmin.ts` | Créer/promouvoir super admin |
| `list-users.ts` | Lister tous les users |
| `check-incidents.ts` | Vérifier incidents |
| `seed-service-points.ts` | Créer service points |
| `seed-intervention-types.ts` | Créer types intervention |

---

**Date**: 2025-11-20  
**Auteur**: Memex AI  
**Status**: ✅ Prêt à utiliser

🚀 **Ready to reset!**
