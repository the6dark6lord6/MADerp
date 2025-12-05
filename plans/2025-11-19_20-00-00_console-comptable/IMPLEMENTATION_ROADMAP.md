# 🗺️ Roadmap d'Implémentation - Console Comptable

## Timeline Visuelle

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    CONSOLE COMPTABLE - 20 JOURS                         │
└─────────────────────────────────────────────────────────────────────────┘

SPRINT 1 (Jours 1-4)         SPRINT 2 (Jours 5-8)         SPRINT 3 (Jours 9-13)
┌─────────────────┐          ┌─────────────────┐          ┌─────────────────┐
│ INFRASTRUCTURE  │──────────│  API & HOOKS    │──────────│  UI COMPONENTS  │
│                 │          │                 │          │                 │
│ • Role account  │          │ • GET queue     │          │ • Page queue    │
│ • Table invoice │          │ • GET details   │          │ • Header        │
│ • Calculator    │          │ • POST create   │          │ • Queue list    │
│ • Tests         │          │ • POST send     │          │ • Cards         │
│                 │          │ • POST paid     │          │ • Sidebar       │
│                 │          │ • 3 Hooks       │          │ • Modal gen     │
└─────────────────┘          └─────────────────┘          └─────────────────┘
        ↓                            ↓                            ↓
    DB Ready                    Data Flow OK              UI Fonctionnel

SPRINT 4 (Jours 14-16)       SPRINT 5 (Jours 17-20)       SPRINT 6 (Future)
┌─────────────────┐          ┌─────────────────┐          ┌─────────────────┐
│ PLACEHOLDERS    │          │     POLISH      │          │   QUICKBOOKS    │
│    & DEBUG      │          │                 │          │                 │
│                 │          │ • Animations    │          │ • OAuth setup   │
│ • Data test     │          │ • Mobile UI     │          │ • Push invoices │
│ • Debug buttons │          │ • Shortcuts     │          │ • Pull payments │
│ • E2E testing   │          │ • Toasts        │          │ • Settings UI   │
│ • Bug fixes     │          │ • UX refine     │          │ • Sync auto     │
└─────────────────┘          └─────────────────┘          └─────────────────┘
        ↓                            ↓                            ↓
  Testing Ready               Production Ready             Fully Integrated

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                    MVP READY                                    COMPLETE
                   (Jour 16)                                    (Jour 26)
```

---

## 📊 Progression par Feature

### Database & Schema
```
[████████████████████████] 100% - Sprint 1
├─ Role accounting
├─ Table invoices
├─ Types TypeScript
└─ Migration
```

### Business Logic
```
[████████████████████████] 100% - Sprint 1
├─ Billing calculator
├─ Time calculations
├─ KM calculations
└─ Tax calculations
```

### API Layer
```
[████████████████████████] 100% - Sprint 2
├─ GET /api/accounting/queue
├─ GET /api/accounting/intervention/[id]
├─ POST /api/accounting/invoice/create
├─ POST /api/accounting/invoice/[id]/send
└─ POST /api/accounting/invoice/[id]/mark-paid
```

### React Layer
```
[████████████████████████] 100% - Sprint 2
├─ useBillingQueue
├─ useInterventionBilling
└─ useInvoiceGenerator
```

### UI Components
```
[████████████████████████] 100% - Sprint 3
├─ Page /accounting
├─ BillingQueueHeader (+ stats)
├─ BillingQueueList
├─ BillingQueueCard
├─ BillingMetrics (sidebar)
├─ InterventionBillingDetails (sidebar)
├─ InvoiceGeneratorModal
├─ InvoiceLineEditor
└─ InvoicePreview
```

### Testing & Debug
```
[████████████████████████] 100% - Sprint 4
├─ Placeholders dev mode
├─ Debug buttons
├─ Scripts création test data
└─ E2E testing flow
```

### Polish
```
[████████████████████████] 100% - Sprint 5
├─ Animations
├─ Mobile responsive
├─ Keyboard shortcuts
└─ Toasts/notifications
```

### QuickBooks
```
[░░░░░░░░░░░░░░░░░░░░░░░░] 0% - Sprint 6 (Future)
├─ OAuth integration
├─ Push invoices
├─ Pull payments
└─ Settings UI
```

---

## 🎯 Milestones Critiques

### Milestone 1: "Database Ready" (Jour 4)
✅ Schema complet
✅ Migrations appliquées
✅ Calculs fonctionnels
🧪 Tests unitaires passent

### Milestone 2: "API Ready" (Jour 8)
✅ Tous les endpoints répondent
✅ Hooks fonctionnels
✅ Auth checks en place
🧪 Tests API passent

### Milestone 3: "UI Functional" (Jour 13)
✅ Page /accounting accessible
✅ Queue affiche interventions
✅ Détails visibles
✅ Generator modal fonctionne
🧪 Flow manuel complet testable

### Milestone 4: "MVP Ready" (Jour 16)
✅ Placeholders dev mode seulement
✅ Debug tools opérationnels
✅ E2E testing complet
✅ Bug fixes appliqués
🚀 **Ready for production testing**

### Milestone 5: "Production Ready" (Jour 20)
✅ Polish appliqué
✅ Mobile responsive
✅ UX raffinée
✅ Performance optimisée
🎉 **Ready for deployment**

### Milestone 6: "Fully Integrated" (Jour 26)
✅ QuickBooks OAuth
✅ Auto-sync fonctionnel
✅ Push/Pull bidirectionnel
🌟 **Feature complete**

---

## 📋 Checklist de Validation (Avant de Démarrer)

### Business Logic
- [ ] Auto-transfert COMPLETED → billing_pending confirmé OK
- [ ] Timer 24h approprié
- [ ] Comptable autonome (pas validation requise)
- [ ] Édition manuelle tous montants autorisée

### Features MVP
- [ ] Queue avec timer + overdue alerts - **Essentiel**
- [ ] Détails intervention (temps, km, médias) - **Essentiel**
- [ ] Générateur facture éditable - **Essentiel**
- [ ] Envoi email client - **Phase 1 ou 2?**
- [ ] Marquer comme payée - **Essentiel**
- [ ] PDF generation - **Phase 1 ou 2?**

### Placeholders
- [ ] Visible dev mode seulement - **Confirmé**
- [ ] Badge 🧪 TEST sur cards - **Confirmé**
- [ ] 5-10 exemples variés - **Confirmé**

### Design
- [ ] Layout 3 colonnes accepté
- [ ] Ou préférence pour design plus simple?

### Integration
- [ ] QuickBooks en Phase 3 (après polish) - **Confirmé**
- [ ] Push/Pull bidirectionnel - **Confirmé**

---

## 🔧 Outils & Technologies

### PDF Generation (MVP)
**Recommandé:** PDFKit
- Server-side rendering
- Templates flexibles
- Bon pour factures
- Intégration Next.js simple

**Alternative:** jsPDF (client-side)

### Email Sending
**Options:**
1. **Resend** - Simple, moderne, bon DX
2. **SendGrid** - Enterprise, robuste
3. **NodeMailer** - Self-hosted, gratuit

**Recommandation:** Resend pour MVP

### QuickBooks (Phase 3)
**SDK:** intuit-oauth + node-quickbooks
**Auth:** OAuth 2.0
**Testing:** Sandbox gratuit

---

## 📊 Estimation Temps Détaillée

### Sprint 1: Infrastructure
```
[MVP-1.1] Role accounting        : 1h
[MVP-1.2] Table invoices         : 3h
[MVP-1.3] Billing calculator     : 6h
Tests                            : 2h
Documentation                    : 1h
──────────────────────────────────────
Total Sprint 1                   : 13h (~2 jours)
```

### Sprint 2: API & Hooks
```
[MVP-2.1] GET queue              : 2h
[MVP-2.2] GET details            : 2h
[MVP-2.3] POST create            : 2h
[MVP-2.4] POST send              : 2h
[MVP-2.5] POST mark-paid         : 1h
[MVP-3.1] useBillingQueue        : 2h
[MVP-3.2] useInterventionBilling : 2h
[MVP-3.3] useInvoiceGenerator    : 2h
Tests                            : 3h
──────────────────────────────────────
Total Sprint 2                   : 18h (~2.5 jours)
```

### Sprint 3: UI Components
```
[MVP-4.1] Page /accounting       : 2h
[MVP-4.2] BillingQueueHeader     : 2h
[MVP-4.3] BillingQueueList       : 2h
[MVP-4.4] BillingQueueCard       : 3h
[MVP-4.5] BillingDetails         : 4h
[MVP-4.6] InvoiceGenerator       : 8h
Integration & styling            : 4h
──────────────────────────────────────
Total Sprint 3                   : 25h (~3.5 jours)
```

### Sprint 4: Placeholders & Testing
```
[MVP-5.1] Placeholders           : 3h
[MVP-5.2] Debug buttons          : 2h
Scripts test data                : 2h
E2E testing                      : 4h
Bug fixes                        : 3h
──────────────────────────────────────
Total Sprint 4                   : 14h (~2 jours)
```

**Total MVP (Sprints 1-4): 70h (~10 jours ouvrables)**

### Sprint 5: Polish (Optionnel)
```
Animations                       : 4h
Mobile responsive                : 6h
Keyboard shortcuts               : 2h
Toasts/notifications             : 2h
UX refinements                   : 4h
──────────────────────────────────────
Total Sprint 5                   : 18h (~2.5 jours)
```

### Sprint 6: QuickBooks (Future)
```
OAuth setup                      : 6h
Push invoices                    : 8h
Pull payments                    : 6h
Mapping logic                    : 4h
UI settings                      : 4h
Testing sandbox                  : 8h
──────────────────────────────────────
Total Sprint 6                   : 36h (~5 jours)
```

**Grand Total avec QuickBooks: 124h (~17-18 jours ouvrables)**

---

## ✅ Ready to Start?

**Plan complet créé dans:**
- 📁 `plans/2025-11-19_20-00-00_console-comptable/`
  - `plan.md` - Description UI détaillée
  - `tasks.json` - 6 tâches structurées
  - `README.md` - Vue d'ensemble
  - `IMPLEMENTATION_ROADMAP.md` - Ce document

**Prochaine étape:**
Confirme les points de validation, puis je démarre Sprint 1! 🚀
