# 🚀 Sprint 1 & 2 - Progression Console Comptable

## Date: 2025-11-19

---

## ✅ Sprint 1: Infrastructure - COMPLÉTÉ (100%)

### Database
- ✅ Rôle 'accounting' ajouté au user table
- ✅ Table `invoice` créée (facturation complète)
- ✅ Table `billing_snooze_log` créée (snooze support-oriented)
- ✅ Table `quickbooks_mapping` créée (sync QB)
- ✅ Script migration: `scripts/add-billing-tables.ts`

### Types TypeScript
- ✅ `lib/types/billing.ts` créé avec:
  - InvoiceLineItem
  - InvoiceAdjustment
  - InvoiceTotals
  - BillingTimeBreakdown
  - BillingKmBreakdown
  - BillingRates
  - SnoozeReason
  - BillingQueueItem

### Service Billing Calculator
- ✅ `lib/services/billing-calculator.ts` créé avec 6 fonctions:
  1. `calculateBillableTime()` - Temps par phase depuis context
  2. `calculateBillableKm()` - Distance GPS avec Haversine
  3. `generateInvoiceLines()` - Auto-génération lignes
  4. `applyFaultAdjustments()` - Ajustements selon faute
  5. `calculateInvoiceTotal()` - Total avec taxes (TPS 5% + TVQ 9.975%)
  6. `calculateBillingDeadline()` - 24h ouvrables (8h-17h, skip weekends)

**Validation:**
- Calculs en CENTS (précision)
- Timer 24h ouvrables (deadline toujours 17h00)
- Skip weekends + nuits
- GPS Haversine pour précision

---

## 🔄 Sprint 2: API & Navigation - EN COURS (17%)

### Navigation
- ✅ Onglet "Comptabilité" ajouté dans RoleTabs
- ✅ Visible pour: accounting, admin, superadmin
- ✅ Page `/accounting` créée (placeholder temporaire)
- ✅ Metadata configurée

### API Endpoints

#### ✅ [1/6] GET /api/accounting/queue
**Fichier:** `app/api/accounting/queue/route.ts`

**Fonctionnalités:**
- Récupère responsibilités billing_pending
- Calcule metrics (total, overdue, urgent, revenus)
- Filtrage: pending, overdue, all
- Tri: urgency, value, date
- Auth check: accounting, admin, superadmin

**Response:**
```typescript
{
  items: BillingQueueItem[], // Avec calculs auto
  metrics: {
    total: number,
    overdue: number,
    urgent: number,
    estimatedRevenueCents: number,
  }
}
```

#### ⏳ [0/5] Endpoints Restants
1. ⏳ GET /api/accounting/intervention/[id]
2. ⏳ POST /api/accounting/invoice/create
3. ⏳ POST /api/accounting/invoice/[id]/snooze
4. ⏳ POST /api/accounting/invoice/[id]/mark-paid
5. ⏳ POST /api/accounting/invoice/[id]/push-to-quickbooks

---

## 📊 Progression Globale

```
Sprint 1: Infrastructure     [████████████████████████] 100%
Sprint 2: API & Hooks        [████░░░░░░░░░░░░░░░░░░░░]  17%
Sprint 3: UI Components      [░░░░░░░░░░░░░░░░░░░░░░░░]   0%
Sprint 4: Placeholders       [░░░░░░░░░░░░░░░░░░░░░░░░]   0%
Sprint 5: QuickBooks         [░░░░░░░░░░░░░░░░░░░░░░░░]   0%

Total: 23% complété
```

---

## 🎯 Prochaines Actions Immédiates

### API Endpoints (Sprint 2 - Suite)
1. GET /api/accounting/intervention/[id] - Détails complets
2. POST /api/accounting/invoice/create - Créer facture
3. POST /api/accounting/invoice/[id]/snooze - Snooze support
4. POST /api/accounting/invoice/[id]/mark-paid - Marquer payée
5. POST /api/accounting/invoice/[id]/push-to-quickbooks - Push QB

### Hooks (Sprint 2 - Suite)
1. useBillingQueue - Queue management
2. useInterventionBilling - Détails intervention
3. useInvoiceGenerator - Édition facture

---

## 💡 Observations

### Timer 24h Ouvrables
**Implémenté avec:**
- Heures 8h-17h (9h par jour)
- Skip weekends
- Skip nuits
- Deadline toujours 17h00

**Exemples:**
- Lundi 14h30 → Mercredi 17h00
- Vendredi 14h00 → Mercredi 17h00 (skip weekend)

### Calculs Auto
**Temps billable:**
- Assessment: Depuis context.assessmentStartTime
- Diagnostic: Depuis context.diagnosticStartTime
- Repair: Depuis context.repairStartTime
- Finalization: Depuis context.finalizationStartTime

**KM billables:**
- GPS tracking avec formule Haversine
- Précision à 100m près

### Fault Integration
**Automatique:**
- Crédit si MAD/Tech absorbe
- Débit si client fault avec temps additionnel
- Evidence URLs incluses

---

## 🧪 Testing

### Vérifier Navigation
1. Login en tant que superadmin
2. Barre navigation → Devrait voir "Comptabilité"
3. Click "Comptabilité" → Page placeholder
4. Status: "Sprint 2 en cours"

### Tester API (via curl ou browser)
```bash
# GET queue (vide pour l'instant car aucune intervention billing_pending)
curl http://localhost:3000/api/accounting/queue
```

---

**Mis à jour:** 2025-11-19
**Par:** Memex AI
**Status:** Sprint 1 ✅ | Sprint 2 🔄 (17%)
