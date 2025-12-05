# 💰 Plan Ajusté - Console Comptable
## Date: 2025-11-19 (Ajustements après feedback)

---

## ✅ Ajustements Confirmés

### 1️⃣ Layout: Collapsible Sidebars + Auto-Expand Cards

**Comportement UX:**
```
État Initial (Sidebars fermées):
┌──┬───────────────────────────────────────────────┬──┐
│◀ │           QUEUE FACTURATION                   │ ▶│
│  │                                               │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │ INT-001 - Transport ABC      🔴 Overdue │  │  │
│  │  │ 2h 15min • 145km • ~$850                │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                                               │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │ INT-002 - Mining Corp       🟢 6h left  │  │  │
│  │  │ 3h 45min • 87km • ~$1,240               │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                                               │  │
└──┴───────────────────────────────────────────────┴──┘
 ↑                                                   ↑
Click pour ouvrir Metrics                    Click pour ouvrir Détails
```

**Click sur une card:**
```
Card Expanded + Sidebars Auto-Open:
┌─────────────┬────────────────────────────┬──────────────┐
│ 📊 METRICS  │    QUEUE (Card Expanded)   │  📄 DÉTAILS  │
│             │                            │              │
│ Revenus:    │ ┌────────────────────────┐ │ INT-001      │
│ $12,450     │ │ INT-001 (EXPANDED)     │ │              │
│             │ │                        │ │ Client Info  │
│ Overdue: 3  │ │ Transport ABC Inc.     │ │ Timeline     │
│             │ │ 🔴 OVERDUE (26h)       │ │ Médias (12)  │
│ [Filtres]   │ │                        │ │              │
│             │ │ ⏱️ 2h 15min            │ │ Facturation: │
│             │ │ 📏 145 km              │ │  Temps: $268 │
│             │ │ 💰 Est: $850           │ │  KM: $217    │
│             │ │                        │ │  Pièces: $362│
│             │ │ Timeline détaillée:    │ │  Total: $847 │
│             │ │ 10:30 - Acceptation    │ │              │
│             │ │ 10:40 - Préparation    │ │ [Actions]    │
│             │ │ 10:48 - Déplacement    │ │              │
│             │ │ ...                    │ │              │
│             │ │                        │ │              │
│             │ │ [💰 Facturer] [📄]     │ │              │
│             │ └────────────────────────┘ │              │
│             │                            │              │
│             │ INT-002 (Collapsed)        │              │
│             │ INT-003 (Collapsed)        │              │
└─────────────┴────────────────────────────┴──────────────┘
```

**Interactions:**
- Click sidebar collapsed → Expand
- Click autre card → Collapse card actuelle + expand nouvelle
- Click ◀ ou ▶ → Toggle sidebar
- Auto-adjust widths: Collapsed = 48px, Open = 250px

---

### 2️⃣ Email: QuickBooks Seulement

**Flow Simplifié:**
```
Comptable génère facture dans MAD CRM
  ↓
Push vers QuickBooks
  ↓
QuickBooks envoie email au client
  ↓
Pull status depuis QuickBooks
  ↓
Update MAD CRM (sent/paid status)
```

**Code Impact:**
- ❌ Pas de service email dans MAD
- ❌ Pas de templates email
- ✅ Juste sync QuickBooks
- ✅ Status tracking depuis QB

**Action dans UI:**
```
[💰 Générer Facture] 
  ↓
Modal Generator → [Générer]
  ↓
Facture créée en DB
  ↓
[📤 Push vers QuickBooks]
  ↓
QuickBooks reçoit → Client reçoit email
  ↓
Status: "sent" (via QB)
```

---

### 3️⃣ PDF & Impression: Phase 2

**MVP (Phase 1):**
- ✅ Données structurées seulement
- ✅ Preview HTML dans modal
- ❌ Pas de PDF download
- ❌ Pas d'impression réseau

**Phase 2:**
- ✅ Génération PDF (PDFKit)
- ✅ Impression réseau automatique
- ✅ Template professionnel
- ✅ Logo, watermark, etc.

**Justification:** QuickBooks génère déjà des PDFs professionnels, donc focus MVP sur les données.

---

### 4️⃣ Timer: 1 Jour Ouvrable

**À Clarifier (3 options):**

**Option A: Fin de journée suivante (17h00)**
```typescript
const completedAt = new Date('2024-11-19 16:30');
const deadline = new Date('2024-11-20 17:00'); // Lendemain 17h
// Simple et prévisible
```

**Option B: 24h ouvrables (skip nuit + weekends)**
```typescript
// Si complété Lundi 16:30
deadline = Mardi 16:30

// Si complété Vendredi 16:30
deadline = Lundi 16:30 (skip weekend)

// Si complété Mardi 23:00 (après heures)
deadline = Jeudi 8:00 (skip nuit)
```

**Option C: Début shift suivant (8h00)**
```typescript
const completedAt = new Date('2024-11-19 16:30');
const deadline = new Date('2024-11-20 08:00'); // Lendemain matin
// Comptable a toute la journée suivante
```

**Laquelle préfères-tu?** 

**Ma recommandation:** Option A (fin journée suivante 17h) - Simple, clair, prévisible.

---

### 5️⃣ Placeholders: Mix avec Real Data

**Pattern Confirmé:**
```typescript
function BillingQueueList() {
  const showDebugTools = useShowDebugTools();
  const { items: realItems } = useBillingQueue();
  
  // Placeholders (5-10 exemples variés)
  const placeholders = PLACEHOLDER_BILLING_ITEMS;
  
  // MIX: Placeholders + Real
  const allItems = showDebugTools 
    ? [...placeholders, ...realItems]  // Dev: Les deux
    : realItems;                       // Prod: Clean
  
  return (
    <>
      {/* Banner info dev mode */}
      {showDebugTools && placeholders.length > 0 && (
        <div className="bg-purple-100 border border-purple-300 rounded p-2 mb-3">
          <p className="text-xs text-purple-800">
            🧪 Dev Mode: {placeholders.length} interventions test + {realItems.length} réelles
          </p>
        </div>
      )}
      
      {/* Liste mixée */}
      {allItems.map(item => (
        <BillingQueueCard
          key={item.incidentId}
          item={item}
          isPlaceholder={item.incidentId.startsWith('PLACEHOLDER-')}
        />
      ))}
    </>
  );
}
```

**Badge visuel sur placeholders:**
```typescript
{isPlaceholder && (
  <span className="absolute top-2 right-2 px-2 py-0.5 bg-purple-600 text-white text-xs rounded">
    🧪 TEST
  </span>
)}
```

**Avantage:** Tester UI avec données variées + voir vraies données en même temps!

---

## 🎨 Layout Collapsible - Spécifications

### États des Sidebars

**État 1: Tout fermé (focus queue)**
```
[◀ 48px] [────── Queue 100% ──────] [48px ▶]
```

**État 2: Sidebar gauche ouverte**
```
[◀ Metrics 250px] [── Queue 60% ──] [48px ▶]
```

**État 3: Sidebar droite ouverte**
```
[◀ 48px] [── Queue 60% ──] [Détails 250px ▶]
```

**État 4: Les deux ouvertes**
```
[◀ Metrics 250px] [Queue 40%] [Détails 250px ▶]
```

### Transitions

**Animation smooth:**
```css
transition: width 0.3s ease-in-out;
```

**Auto-expand sur card click:**
```typescript
const handleCardClick = (incidentId: string) => {
  setSelectedId(incidentId);
  
  // Auto-open sidebar droite si fermée
  if (!rightSidebarOpen) {
    setRightSidebarOpen(true);
  }
};
```

**Card expansion:**
```typescript
// Card normale (collapsed)
height: auto (min 120px)

// Card sélectionnée (expanded)
height: auto (peut aller jusqu'à 400px)
padding: plus généreux
show: Timeline détaillée, actions supplémentaires
```

---

## 📤 Envoi Email: QuickBooks Native

### Flow Final (avec QB)

```
MAD CRM                          QuickBooks
────────────────────────────────────────────────
1. Générer facture
   - Calculs auto
   - Édition manuelle
   ↓
2. [Push vers QuickBooks] ──────→ Facture créée
                                   ↓
                                 3. QB envoie email
                                    automatiquement
                                   ↓
4. Poll status ←───────────────── 4. Status updated
   - sent
   - viewed
   - paid
   ↓
5. Update local DB
   - invoice.status = 'sent'
   - Transfert responsibility
```

**Avantages:**
- ✅ Un seul système d'envoi (QB)
- ✅ Client reçoit email de QuickBooks (professionnel)
- ✅ Historique centralisé dans QB
- ✅ Templates QB (déjà configurés)
- ✅ Moins de code MAD CRM (simplicité)

**Changements au plan:**
- ❌ Retirer [MVP-2.4] POST send email
- ❌ Retirer service email (Resend/SendGrid)
- ✅ Ajouter [INTEGRATION] Pull invoice status from QB
- ✅ Button devient "Push vers QuickBooks"

---

## 📄 PDF: Phase 2 avec Impression Réseau

**MVP (Phase 1):**
- Preview HTML dans modal
- Export données pour QB
- Pas de PDF local

**Phase 2:**
- PDFKit generation
- Template professionnel
- Logo, watermark
- **Impression réseau automatique:**
  ```typescript
  // Envoyer PDF à imprimante réseau
  printInvoice(invoiceId, printerId)
  
  // Config imprimantes
  networkPrinters = [
    { id: 'MAD-OFFICE-01', name: 'Bureau Principal' },
    { id: 'MAD-WAREHOUSE-01', name: 'Entrepôt' },
  ]
  ```

---

## ⏰ Timer: 1 Jour Ouvrable Complet

**Ma recommandation (besoin confirmation):**

**Option: Fin de journée ouvrable suivante**
```typescript
function calculateBillingDeadline(completedAt: Date): Date {
  const endOfDay = new Date(completedAt);
  endOfDay.setHours(17, 0, 0, 0); // 17h00
  
  // Si complété avant 17h aujourd'hui → deadline demain 17h
  // Si complété après 17h aujourd'hui → deadline après-demain 17h
  if (completedAt.getHours() < 17) {
    endOfDay.setDate(endOfDay.getDate() + 1); // +1 jour
  } else {
    endOfDay.setDate(endOfDay.getDate() + 2); // +2 jours
  }
  
  // Skip weekends
  const dayOfWeek = endOfDay.getDay();
  if (dayOfWeek === 6) { // Samedi → Lundi
    endOfDay.setDate(endOfDay.getDate() + 2);
  } else if (dayOfWeek === 0) { // Dimanche → Lundi
    endOfDay.setDate(endOfDay.getDate() + 1);
  }
  
  return endOfDay;
}
```

**Exemples:**
```
Lundi 14h30 complété → Mardi 17h00 deadline (27h)
Lundi 18h00 complété → Mercredi 17h00 deadline (47h)
Vendredi 14h00 complété → Lundi 17h00 deadline (skip weekend)
Vendredi 18h00 complété → Mardi 17h00 deadline
```

**Ou tu préfères une logique différente?** 🤔

---

## 🎨 Layout Collapsible - Implémentation

### Component Structure

```typescript
function AccountingQueuePage() {
  const [leftOpen, setLeftOpen] = useState(true);   // Metrics
  const [rightOpen, setRightOpen] = useState(false); // Détails
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  const handleCardSelect = (id: string) => {
    setSelectedId(id);
    
    // Auto-open right sidebar si fermée
    if (!rightOpen) {
      setRightOpen(true);
    }
  };
  
  return (
    <div className="flex gap-4">
      {/* Left Sidebar - Metrics */}
      <div 
        className={`
          transition-all duration-300 ease-in-out
          ${leftOpen ? 'w-64' : 'w-12'}
          flex-shrink-0
        `}
      >
        {leftOpen ? (
          <BillingMetrics onCollapse={() => setLeftOpen(false)} />
        ) : (
          <CollapsedSidebar 
            side="left"
            icon="📊"
            onExpand={() => setLeftOpen(true)}
          />
        )}
      </div>
      
      {/* Main Content - Queue */}
      <div className="flex-1 min-w-0">
        <BillingQueueList
          selectedId={selectedId}
          onCardSelect={handleCardSelect}
        />
      </div>
      
      {/* Right Sidebar - Détails */}
      <div 
        className={`
          transition-all duration-300 ease-in-out
          ${rightOpen ? 'w-80' : 'w-12'}
          flex-shrink-0
        `}
      >
        {rightOpen ? (
          <InterventionBillingDetails 
            incidentId={selectedId}
            onCollapse={() => setRightOpen(false)}
          />
        ) : (
          <CollapsedSidebar 
            side="right"
            icon="📄"
            onExpand={() => setRightOpen(true)}
          />
        )}
      </div>
    </div>
  );
}
```

### Collapsed Sidebar Visual

```typescript
function CollapsedSidebar({ side, icon, onExpand }) {
  return (
    <button
      onClick={onExpand}
      className="h-full w-12 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg flex items-center justify-center text-2xl transition-colors"
      title={side === 'left' ? 'Ouvrir Métriques' : 'Ouvrir Détails'}
    >
      <span className="rotate-0">{icon}</span>
    </button>
  );
}
```

### Card Expanded State

```typescript
function BillingQueueCard({ item, selected, onSelect }) {
  return (
    <div 
      className={`
        border rounded-lg transition-all duration-300 cursor-pointer
        ${selected 
          ? 'border-blue-500 bg-blue-50 p-6 shadow-lg' 
          : 'border-slate-200 bg-white p-4 hover:shadow-md'
        }
      `}
      onClick={onSelect}
    >
      {/* Header toujours visible */}
      <CardHeader item={item} />
      
      {/* Détails expandables */}
      {selected && (
        <div className="mt-4 space-y-3 animate-fadeIn">
          <TimelinePreview context={item.context} />
          <BillingBreakdown billing={item.billing} />
          <QuickActions item={item} />
        </div>
      )}
      
      {/* Footer compact si collapsed */}
      {!selected && (
        <CardFooter item={item} />
      )}
    </div>
  );
}
```

---

## 🔄 Sync QuickBooks - Flow Détaillé

### Push Invoice (Create)

```typescript
async function pushInvoiceToQuickBooks(invoice: Invoice) {
  // 1. Transform MAD format → QB format
  const qbInvoice = {
    CustomerRef: { value: getQBCustomerId(invoice.clientCompany) },
    Line: invoice.lineItems.map(item => ({
      Amount: item.totalCents / 100,
      DetailType: 'SalesItemLineDetail',
      SalesItemLineDetail: {
        ItemRef: { value: getQBItemId(item.type) },
        Qty: item.quantity,
        UnitPrice: item.unitPrice / 100,
      },
      Description: item.description,
    })),
    // Taxes, terms, etc.
  };
  
  // 2. POST to QuickBooks API
  const qbResponse = await qbAPI.createInvoice(qbInvoice);
  
  // 3. Save mapping MAD ↔ QB
  await db.insert(quickbooksMapping).values({
    id: nanoid(),
    madEntityType: 'invoice',
    madEntityId: invoice.id,
    qbEntityId: qbResponse.Invoice.Id,
    qbSyncToken: qbResponse.Invoice.SyncToken,
    lastSyncedAt: new Date(),
    syncStatus: 'synced',
  });
  
  // 4. QB envoie email automatiquement (selon config QB)
  
  return { success: true, qbInvoiceId: qbResponse.Invoice.Id };
}
```

### Pull Status (Sync)

```typescript
async function syncInvoiceStatus(invoiceId: string) {
  // 1. Get QB ID from mapping
  const mapping = await getQBMapping(invoiceId);
  
  // 2. Fetch from QB
  const qbInvoice = await qbAPI.getInvoice(mapping.qbEntityId);
  
  // 3. Update local status
  const newStatus = mapQBStatusToMAD(qbInvoice.EmailStatus, qbInvoice.Balance);
  
  await db.update(invoice)
    .set({ 
      status: newStatus,
      sentAt: qbInvoice.EmailedDate,
      paidAt: qbInvoice.Balance === 0 ? new Date() : null,
    })
    .where(eq(invoice.id, invoiceId));
  
  return { status: newStatus };
}
```

**Auto-sync:** Poll QB chaque 15 min pour updates

---

## 📋 Plan Révisé - Structure

### Sprint 1: Infrastructure (3 jours)
- [x] Role accounting
- [x] Table invoices
- [x] Billing calculator
- [x] Timer logic (1 jour ouvrable)

### Sprint 2: API & Hooks (3 jours)
- [x] GET queue
- [x] GET intervention details
- [x] POST create invoice
- [x] ~~POST send email~~ ❌ RETIRÉ
- [x] POST mark-paid
- [x] 3 Hooks

### Sprint 3: UI Collapsible (4 jours)
- [x] Page avec sidebars collapsible
- [x] Card expand/collapse
- [x] Auto-expand logic
- [x] Animations smooth
- [x] Generator modal

### Sprint 4: Placeholders & Testing (2 jours)
- [x] Placeholders dev mode
- [x] Mix avec real data
- [x] Debug buttons
- [x] E2E testing

### Sprint 5: QuickBooks Integration (5 jours)
- [x] OAuth setup
- [x] Push invoices (create)
- [x] Pull status (sync)
- [x] Mapping table
- [x] Settings UI

**Total Révisé: 17 jours (vs 20 original)**

---

## ✅ Validation Finale Avant Codage

Confirme ces points:

### Workflow
- [x] Auto-transfert COMPLETED → billing_pending ✅
- [ ] **Timer:** Option A (lendemain 17h), B (24h ouvrables), ou C (lendemain 8h)?
- [x] Comptable autonome (pas validation requise) ✅
- [x] Édition manuelle tous montants ✅

### Features MVP
- [x] Queue + timer + overdue ✅
- [x] Détails (temps, km, médias) ✅
- [x] Generator éditable ✅
- [x] ~~Email~~ → QuickBooks handle ✅
- [x] Mark paid ✅
- [ ] **PDF:** Phase 2 confirmé ✅

### UI/UX
- [x] Layout 3 colonnes collapsible ✅
- [x] Auto-expand card + sidebar ✅
- [x] Smooth animations ✅

### Placeholders
- [x] Dev mode seulement ✅
- [x] Mix avec real data ✅
- [x] Badge 🧪 TEST ✅

### QuickBooks
- [x] Push invoices (Phase intégration) ✅
- [x] Pull status sync ✅
- [ ] **Timeline:** Après MVP ou parallèle?

---

## 🚀 Prêt à Commencer?

**Il me manque juste:**
1. **Confirmation timer** - Option A, B, ou C?
2. **QuickBooks timeline** - Après MVP complet ou en parallèle?

Réponds et je démarre Sprint 1! 💪
