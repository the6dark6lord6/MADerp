# 💰 Console Comptable - Plan d'Implémentation

## 📋 Vue d'Ensemble

**Objectif:** Console complète pour le rôle comptable dans le système Hot Potato
**Durée Estimée:** 15-20 heures (MVP complet)
**Priorité:** Phase 4 du projet MAD CRM

---

## 🎯 Principes Directeurs

### 1. Continuation Hot Potato
```
Tech COMPLETED → Comptable billing_pending (24h timer) → Client payment_pending (30j timer)
```

### 2. Placeholders Dev Mode Only
- ✅ Données test visibles SEULEMENT en dev mode
- ✅ Badge 🧪 TEST sur items placeholder
- ✅ Disparaissent en mode production
- ✅ Permet tester le flow réel sans pollution

### 3. Auto-Calculs + Édition Manuelle
- ✅ Temps billables auto-calculés depuis state machine
- ✅ KM billables auto-calculés depuis GPS tracking
- ✅ Comptable peut ajuster/modifier tout
- ✅ Transparence totale (médias, timeline)

### 4. QuickBooks Integration (Phase 3)
- ⏳ Après polissage initial
- ⏳ Push/Pull bidirectionnel
- ⏳ Sync automatique configurable

---

## 📐 Architecture Proposée

### Layout 3 Colonnes

```
┌────────────┬─────────────────────┬─────────────┐
│  Metrics   │   Queue Billing     │   Détails   │
│  (3 cols)  │     (6 cols)        │   (3 cols)  │
│            │                     │             │
│  KPIs      │  Cards interventions│  Onglets:   │
│  Filtres   │  à facturer         │  - Résumé   │
│  Stats     │                     │  - Timeline │
│            │  Tri par urgence    │  - Médias   │
│            │                     │  - Billing  │
└────────────┴─────────────────────┴─────────────┘
```

---

## 📦 Livrables par Sprint

### Sprint 1: Infrastructure (3-4 jours)
**Livrables:**
- ✅ Rôle 'accounting' dans schema
- ✅ Table invoices complète
- ✅ Service billing-calculator.ts
- ✅ Tests unitaires calculs

**Validation:**
- Migration DB appliquée
- Calculs précis (tests passent)
- Types TypeScript corrects

---

### Sprint 2: API & Hooks (3-4 jours)
**Livrables:**
- ✅ 5 API endpoints accounting
- ✅ 3 hooks custom
- ✅ Auth checks role

**Validation:**
- Endpoints répondent 200
- Hooks retournent données correctes
- Auth bloque non-accounting users

---

### Sprint 3: UI Components (4-5 jours)
**Livrables:**
- ✅ Page /accounting
- ✅ BillingQueueHeader
- ✅ BillingQueueList
- ✅ BillingQueueCard
- ✅ InterventionBillingDetails
- ✅ InvoiceGeneratorModal

**Validation:**
- Layout responsive
- Navigation fluide
- Aucune erreur console

---

### Sprint 4: Placeholders & Debug (2-3 jours)
**Livrables:**
- ✅ Placeholders conditionnés dev mode
- ✅ Boutons debug accounting
- ✅ Script création données test
- ✅ Testing end-to-end

**Validation:**
- Placeholders visibles SEULEMENT si dev mode ON
- Boutons debug fonctionnels
- Flow complet testable

---

### Sprint 5: Polish (3-4 jours) - Optionnel Phase 1
**Livrables:**
- ✅ Animations & transitions
- ✅ Mobile responsive
- ✅ Keyboard shortcuts
- ✅ Toast notifications

---

### Sprint 6: QuickBooks (5-6 jours) - Phase 3
**Livrables:**
- ✅ OAuth QuickBooks
- ✅ Push invoices
- ✅ Pull payments
- ✅ UI settings sync

---

## 🎨 Composants Clés

### Components à Créer (11)
1. `BillingQueueHeader` - Stats + alerts
2. `BillingQueueList` - Liste des interventions
3. `BillingQueueCard` - Card intervention individuelle
4. `BillingMetrics` - KPIs sidebar
5. `BillingFilters` - Filtres rapides
6. `InterventionBillingDetails` - Sidebar détails
7. `BillingTab` - Onglet facturation
8. `MediaGalleryTab` - Onglet médias
9. `InvoiceGeneratorModal` - Modal génération
10. `InvoiceLineEditor` - Édition ligne
11. `InvoicePreview` - Preview PDF

### Hooks à Créer (3)
1. `useBillingQueue` - Queue management
2. `useInterventionBilling` - Détails intervention
3. `useInvoiceGenerator` - Édition facture

### Services à Créer (2)
1. `billing-calculator.ts` - Calculs auto
2. `quickbooks-integration.ts` - QuickBooks API (Phase 3)

---

## 🧪 Stratégie Placeholders

### Principe
**Placeholders = Données de démo SEULEMENT en dev mode**

### Implémentation
```typescript
const showDebugTools = useShowDebugTools();

const realItems = await fetchBillingQueue();
const placeholderItems = PLACEHOLDER_BILLING_ITEMS; // Constant

const displayItems = showDebugTools 
  ? [...placeholderItems, ...realItems]  // Dev: Montre tout
  : realItems;                           // Prod: Seulement réel
```

### Indicateurs Visuels
- Badge "🧪 TEST" sur cards placeholder
- Bordure purple pour distinction
- Background purple/50 léger
- Disabled certaines actions (ex: vraiment envoyer email)

### Données Placeholder
```typescript
const PLACEHOLDER_BILLING_ITEMS = [
  {
    incidentId: 'PLACEHOLDER-001',
    clientCompany: '🧪 Transport ABC Inc. (Test)',
    isOverdue: true,
    timeRemainingMinutes: -120,
    estimatedTotalCents: 85000,
    billableMinutes: 135,
    billableKm: 145,
    // ... données complètes réalistes
  },
  // ... 5-10 exemples variés
];
```

---

## 📝 Notes Importantes

### Calculs en Cents
**Toujours utiliser cents pour éviter erreurs float:**
```typescript
// ❌ Mauvais
const total = 12.50 + 0.625; // 13.125 → Problèmes arrondis

// ✅ Bon
const totalCents = 1250 + 63; // 1313 cents = $13.13
```

### Timer Responsibility Chain
**Déjà implémenté dans système:**
- transferToBilling() existe déjà
- Timer 24h configuré
- Besoin juste de UI pour visualiser

### QuickBooks OAuth
**Complexité moyenne:**
- OAuth 2.0 standard
- Sandbox testing disponible
- Documentation complète Intuit
- Prévoir 1 semaine testing

### PDF Generation
**Options:**
1. **PDFKit** (Node.js) - Server-side
2. **jsPDF** (Client) - Browser
3. **Puppeteer** (Headless Chrome) - Plus flexible
4. **Template service externe** (ex: DocRaptor)

**Recommandation:** PDFKit pour MVP (simple, rapide)

---

## 🚀 Prochaine Action

**Validation requise avant codage:**

1. **Layout** - 3 colonnes OK ou préfères-tu plus simple?
2. **Features MVP** - Liste correcte ou ajouter/retirer quelque chose?
3. **Placeholders** - Approche dev mode OK?
4. **QuickBooks** - Phase 3 après polish OK?
5. **PDF** - MVP ou Phase 2?

**Une fois validé, je commence par:**
→ Sprint 1 (Infrastructure) → 3-4 jours

---

**Plan créé le:** 2025-11-19
**Par:** Memex AI Assistant  
**Basé sur:** Discussion UI/UX console comptable
**Status:** ⏸️ En attente de validation avant implémentation
