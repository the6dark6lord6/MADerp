# Système de Facturation - Spécification

## Vue d'ensemble

Le système de facturation prend le relais automatiquement après la complétion d'une intervention. La responsabilité (patate chaude) est transférée du tech à l'équipe de facturation.

## Architecture

### 1. Déclenchement Automatique

**Quand**: Transition `ARRIVE_AT_BASE` → État `COMPLETED`

**Actions**:
- ✅ Intervention marquée comme `completedAt`
- ✅ Transfert de responsabilité vers `billing_pending`
- ✅ Création d'un enregistrement dans `responsibility_chain`
- ✅ Timer de 24h pour préparer la facture

### 2. Données Disponibles pour Facturation

**Informations Client**:
- `clientCompany` - Nom de l'entreprise
- `onsiteContactName` / `onsiteContactPhone`
- `responsibleName` / `responsiblePhone` - Responsable facturation

**Détails Intervention**:
- `interventionTypeId` - Type d'intervention
- `problemNature` - Nature du problème
- `locationAddress` - Lieu d'intervention

**Temps & Déplacements**:
- `kmBillable` - Kilomètres facturables
- `timeBillableMinutes` - Temps facturable
- Calcul automatique depuis les timestamps GPS et punch clock

**Médias & Documentation**:
- Photos d'arrivée (VIN, odomètre, dommages)
- Vidéos diagnostic (hypothèses techniques)
- Vidéos réparation (travail effectué)
- Photos finales (après réparation)
- Rapport vocal final (résumé complet)

**Pièces Utilisées**:
- Extraites des vidéos de réparation (numéros de pièces mentionnés)
- Future: Table `parts_used` dédiée

### 3. Workflow de Facturation

```
COMPLETED 
  ↓
billing_pending (24h timer)
  ↓
[Équipe Facturation]
  - Vérifie les médias (qualité, complétude)
  - Calcule temps/km facturables
  - Identifie pièces utilisées
  - Génère facture PDF
  ↓
client_payment_pending
  ↓
[Client paie]
  ↓
completed (final)
```

### 4. Table `responsibility_chain`

**Enregistrement créé automatiquement**:
```typescript
{
  id: string;
  incidentId: string;
  currentHolder: accountingUserId;
  currentHolderRole: 'accounting';
  stage: 'billing_pending';
  receivedAt: Date; // Maintenant
  expectedHandoffMinutes: 1440; // 24 heures
  overdueAt: Date; // +24h
  isOverdue: false;
  previousHolder: techId;
  previousHolderDurationMinutes: calculé;
}
```

### 5. Dashboard Facturation (Future)

**Vue Comptabilité**:
- Liste des interventions `billing_pending`
- Filtres: Par date, par tech, par type, overdue
- Timer visible pour chaque intervention
- Accès rapide à tous les médias
- Calculateur automatique de tarifs

**Actions Disponibles**:
- Visionner tous les médias
- Télécharger package complet (ZIP)
- Marquer "Revue complète"
- Générer facture PDF
- Envoyer au client
- Marquer comme "en attente paiement"

### 6. Calculs Automatiques

#### Kilomètres Facturables
```typescript
const kmBillable = 
  distanceFromBaseToSite + // GPS tracking
  distanceFromSiteToBase;  // GPS tracking
```

#### Temps Facturable
```typescript
const timeBillable = 
  (arrivalTime - departureTime) +          // Temps déplacement aller
  (assessmentTime - arrivalTime) +         // Temps assessment
  (diagnosticTime - assessmentTime) +      // Temps diagnostic
  (repairTime - diagnosticTime) +          // Temps réparation
  (finalizationTime - repairTime) +        // Temps finalisation
  (baseArrivalTime - siteDepartureTime);   // Temps retour
```

**Sources**:
- Timestamps dans `stateContext`
- Events dans `punch_clock_event`
- GPS tracking points

### 7. Intégration Future (Hors MVP)

**Système de facturation externe**:
- API QuickBooks / Sage / Xero
- Génération automatique de factures
- Envoi automatique par email
- Tracking statut paiement

**IA pour extraction de données**:
- OCR pour numéros de pièces dans vidéos
- Reconnaissance vocale pour rapports audio
- Auto-complétion détails facture

## MVP - Ce qui est implémenté

✅ **Transfert automatique à billing**:
- Service `responsibility-service.ts`
- Fonction `transferToBilling()`
- Déclenchement après `ARRIVE_AT_BASE`

✅ **Table responsibility_chain**:
- Schéma complet avec tous les champs
- Timer de 24h
- Tracking previousHolder

✅ **Données disponibles**:
- Toutes les infos intervention
- Tous les médias uploadés
- Timestamps complets

## MVP - Ce qui reste à faire

⏳ **Dashboard Comptabilité** (Phase 4):
- Interface listant interventions `billing_pending`
- Accès rapide aux médias
- Actions "Générer facture", "Envoyer"

⏳ **Calcul automatique tarifs**:
- Formules km + temps
- Intégration grille tarifaire

⏳ **Génération facture PDF**:
- Template professionnel
- Logo MAD Services
- Tous les détails

⏳ **Notifications**:
- Email équipe facturation quand nouvelle intervention
- Rappel si overdue (>24h)

## Notes Techniques

### Service créé
- `lib/services/responsibility-service.ts`
- `transferToBilling()` - Transfert automatique
- `getCurrentResponsibility()` - Obtenir responsabilité actuelle
- `markAsOverdue()` - Marquer comme en retard

### Intégration API
- `app/api/intervention/[id]/transition/route.ts`
- Ligne ~115: Appel `transferToBilling()` après `ARRIVE_AT_BASE`
- Gestion d'erreur: ne bloque pas la complétion si transfert échoue

### Base de données
- Table `responsibility_chain` - tracking complet
- Champ `incident.billingLocked` - empêche modifications post-facturation
- Champ `incident.completedAt` - timestamp de complétion

## Philosophie

Le système de facturation suit la même philosophie "Hot Potato":
- **Timer visible** = urgence claire
- **Responsabilité nommée** = accountability
- **Pas de zone grise** = toujours assigné à quelqu'un
- **Transparence** = tout le monde voit qui détient la patate

La facturation n'est PAS un trou noir où les interventions disparaissent. C'est une étape trackée comme toutes les autres.
