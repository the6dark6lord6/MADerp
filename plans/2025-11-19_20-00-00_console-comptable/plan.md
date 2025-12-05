# 💰 Plan d'Implémentation - Console Comptable

## Date: 2025-11-19
## Durée Estimée: 15-20 heures
## Priorité: Phase 4 du MVP

---

## 🎯 Objectif

Créer une console complète pour le rôle comptable permettant de:
1. Recevoir automatiquement les interventions complétées (billing_pending)
2. Préparer et générer les factures avec données auto-calculées
3. Transférer la responsabilité au client (payment_pending)
4. Suivre les paiements et métriques de performance

**Principe:** Continuation du système "Hot Potato" - Comptable reçoit la patate chaude après tech, puis transfert au client.

---

## 📋 Sections du Plan

### [MVP] - Fonctionnalités Essentielles (Phase 1)
Minimum viable pour facturer les interventions

### [POLISH] - Polissage & UX (Phase 2)
Amélioration de l'expérience utilisateur

### [INTEGRATION] - QuickBooks (Phase 3)
Push/Pull avec comptabilité externe

### [ADVANCED] - Features Avancés (Phase 4)
Analytics, automation, collections

---

## [MVP] Section 1: Infrastructure & Database

### [MVP-1.1] Ajouter Rôle "accounting"

**Fichiers:**
- `db/schema.ts` - Ajouter 'accounting' au enum role
- Migration database

**Tasks:**
```typescript
// Schema user table
role: text('role', { 
  enum: ['tech', 'dispatcher', 'admin', 'superadmin', 'accounting'] 
}).notNull().default('tech'),
```

**Validation:**
- Role 'accounting' disponible
- Better Auth supporte le nouveau role

---

### [MVP-1.2] Table Invoices (Factures)

**Fichier:** `db/schema.ts`

**Schema:**
```typescript
export const invoice = sqliteTable('invoice', {
  id: text('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(), // FAC-2024-001245
  incidentId: text('incident_id').notNull().references(() => incident.id),
  
  // Client info (snapshot pour PDF)
  clientCompany: text('client_company').notNull(),
  clientContact: text('client_contact'),
  clientEmail: text('client_email'),
  clientPhone: text('client_phone'),
  clientAddress: text('client_address'),
  
  // Facturation
  status: text('status', { 
    enum: ['draft', 'generated', 'sent', 'paid', 'overdue', 'disputed', 'cancelled'] 
  }).notNull().default('draft'),
  
  // Montants (en cents pour précision)
  subtotalCents: integer('subtotal_cents').notNull(), // Avant taxes
  tpsCents: integer('tps_cents').notNull(), // 5%
  tvqCents: integer('tvq_cents').notNull(), // 9.975%
  totalCents: integer('total_cents').notNull(), // Total final
  
  // Lignes de facturation (stored as JSON)
  lineItems: text('line_items', { mode: 'json' }).$type<InvoiceLineItem[]>().notNull(),
  
  // Ajustements (fautes, crédits)
  adjustments: text('adjustments', { mode: 'json' }).$type<InvoiceAdjustment[]>(),
  
  // Metadata
  notes: text('notes'),
  termsNet: integer('terms_net').notNull().default(30), // Net 30 jours
  discount: integer('discount').default(0), // Pourcentage
  
  // Dates
  issuedAt: integer('issued_at', { mode: 'timestamp' }),
  dueAt: integer('due_at', { mode: 'timestamp' }),
  paidAt: integer('paid_at', { mode: 'timestamp' }),
  
  // Payment
  paymentMethod: text('payment_method', { 
    enum: ['wire', 'check', 'card', 'cash', 'other'] 
  }),
  paymentReference: text('payment_reference'),
  
  // Tracking
  createdBy: text('created_by').notNull().references(() => user.id),
  sentBy: text('sent_by').references(() => user.id),
  approvedBy: text('approved_by').references(() => user.id),
  
  // PDF
  pdfUrl: text('pdf_url'), // Stored PDF location
  
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export interface InvoiceLineItem {
  id: string;
  type: 'labor' | 'travel' | 'parts' | 'materials' | 'custom';
  description: string;
  quantity: number;
  unitPrice: number; // En cents
  totalCents: number;
  taxable: boolean;
  metadata?: any; // GPS, duration, etc.
}

export interface InvoiceAdjustment {
  id: string;
  type: 'credit' | 'debit' | 'discount';
  reason: string;
  amountCents: number;
  faultParty?: 'mad' | 'tech' | 'client';
  evidenceUrls?: string[]; // Vidéos/photos justification
}
```

**Validation:**
- Table créée avec tous les champs
- Types TypeScript définis
- Migration appliquée

---

### [MVP-1.3] Service: Billing Calculator

**Fichier:** `lib/services/billing-calculator.ts`

**Fonctions:**
```typescript
// Calcule temps billable par phase
calculateBillableTime(context: InterventionContext): {
  assessmentMinutes: number;
  diagnosticMinutes: number;
  repairMinutes: number;
  finalizationMinutes: number;
  totalBillableMinutes: number;
  totalNonBillableMinutes: number; // Travel
}

// Calcule KM billables depuis GPS tracking
calculateBillableKm(incidentId: string): Promise<{
  travelToSiteKm: number;
  travelToBaseKm: number;
  totalKm: number;
}>

// Génère lignes de facturation auto
generateInvoiceLines(incident): Promise<InvoiceLineItem[]>

// Applique ajustements de faute
applyFaultAdjustments(
  incident, 
  faultDetermination
): InvoiceAdjustment[]

// Calcule total avec taxes
calculateInvoiceTotal(
  lineItems: InvoiceLineItem[],
  adjustments: InvoiceAdjustment[],
  discount: number
): {
  subtotalCents: number;
  tpsCents: number;
  tvqCents: number;
  totalCents: number;
}
```

**Validation:**
- Calculs précis (cents, pas floats)
- GPS tracking utilisé pour KM
- Context state machine pour temps
- Fault determination intégré

---

## [MVP] Section 2: API Endpoints

### [MVP-2.1] GET /api/accounting/queue

**Purpose:** Liste des interventions billing_pending

**Query Params:**
- `status`: 'pending' | 'overdue' | 'all'
- `branchId`: filter par branche
- `sortBy`: 'urgency' | 'value' | 'date'

**Response:**
```typescript
{
  items: [
    {
      incidentId: string;
      invoiceId?: string; // Si draft existe
      clientCompany: string;
      problemNature: string;
      techName: string;
      completedAt: Date;
      
      // Responsibility chain
      receivedAt: Date;
      deadlineAt: Date;
      timeRemainingMinutes: number;
      isOverdue: boolean;
      
      // Billing preview
      estimatedTotalCents: number;
      billableMinutes: number;
      billableKm: number;
      hasFaultDetermination: boolean;
      
      // Quick actions
      canGenerate: boolean;
      canSend: boolean;
    }
  ],
  total: number;
  overdue: number;
  urgent: number;
}
```

---

### [MVP-2.2] GET /api/accounting/intervention/[id]

**Purpose:** Détails complets pour facturation

**Response:**
```typescript
{
  incident: {...},
  context: {...}, // State machine context
  tech: {...},
  
  // Billing data (auto-calculés)
  billing: {
    timeBreakdown: {
      assessment: 18,
      diagnostic: 25,
      repair: 52,
      finalization: 14,
      total: 109, // minutes
    },
    kmBreakdown: {
      toSite: 72,
      toBase: 73,
      total: 145,
    },
    lineItems: InvoiceLineItem[],
    adjustments: InvoiceAdjustment[],
    estimatedTotalCents: number,
  },
  
  // Media
  media: {
    photos: MediaAsset[],
    videos: MediaAsset[],
    audio: MediaAsset[],
  },
  
  // Fault (si présent)
  faultDetermination?: {...},
  
  // Invoice (si existe)
  invoice?: {...},
}
```

---

### [MVP-2.3] POST /api/accounting/invoice/create

**Purpose:** Créer facture (draft ou final)

**Body:**
```typescript
{
  incidentId: string;
  lineItems: InvoiceLineItem[];
  adjustments?: InvoiceAdjustment[];
  notes?: string;
  discount?: number;
  termsNet?: number;
  status: 'draft' | 'generated';
}
```

**Response:**
```typescript
{
  invoice: {...},
  invoiceNumber: string,
  pdfUrl?: string, // Si generated
}
```

**Side-effects:**
- Génère invoice number unique
- Si status='generated' → Génère PDF
- Update responsibility_chain si envoi

---

### [MVP-2.4] POST /api/accounting/invoice/[id]/send

**Purpose:** Envoyer facture au client

**Body:**
```typescript
{
  email: string;
  cc?: string[];
  message?: string; // Custom message
}
```

**Response:**
```typescript
{
  success: boolean;
  sentAt: Date;
  emailId: string; // Pour tracking
}
```

**Side-effects:**
- Invoice status → 'sent'
- Transfert responsibility: accounting → client
- Timer payment 30 jours démarre
- Email envoyé avec PDF

---

### [MVP-2.5] POST /api/accounting/invoice/[id]/mark-paid

**Purpose:** Enregistrer paiement

**Body:**
```typescript
{
  paidAt: Date;
  paymentMethod: 'wire' | 'check' | 'card' | 'cash' | 'other';
  paymentReference?: string;
  notes?: string;
}
```

**Side-effects:**
- Invoice status → 'paid'
- Responsibility chain → 'completed' (fin du cycle)
- Libère le comptable de cette patate chaude

---

## [MVP] Section 3: React Hooks

### [MVP-3.1] Hook: useBillingQueue

**Fichier:** `lib/hooks/useBillingQueue.ts`

```typescript
interface UseBillingQueueOptions {
  branchId?: string;
  status?: 'pending' | 'overdue' | 'all';
  sortBy?: 'urgency' | 'value' | 'date';
  pollInterval?: number; // Default 60000 (1 min)
}

function useBillingQueue(options) {
  // State
  const [items, setItems] = useState<BillingQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Metrics
  const metrics = useMemo(() => ({
    total: items.length,
    overdue: items.filter(i => i.isOverdue).length,
    urgent: items.filter(i => i.timeRemainingMinutes < 240).length,
    estimatedRevenue: items.reduce((sum, i) => sum + i.estimatedTotalCents, 0),
  }), [items]);
  
  // Actions
  const refresh = async () => {...};
  
  return { items, metrics, loading, error, refresh };
}
```

---

### [MVP-3.2] Hook: useInterventionBilling

**Fichier:** `lib/hooks/useInterventionBilling.ts`

```typescript
function useInterventionBilling(incidentId: string) {
  // Fetch intervention + billing data
  const [data, setData] = useState<InterventionBillingData | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Actions
  const generateInvoice = async (data: InvoiceCreateData) => {...};
  const sendInvoice = async (invoiceId: string, email: string) => {...};
  const markPaid = async (invoiceId: string, payment: PaymentData) => {...};
  
  return { data, loading, generateInvoice, sendInvoice, markPaid };
}
```

---

### [MVP-3.3] Hook: useInvoiceGenerator

**Fichier:** `lib/hooks/useInvoiceGenerator.ts`

```typescript
function useInvoiceGenerator(incidentId: string) {
  // Line items editing
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([]);
  const [adjustments, setAdjustments] = useState<InvoiceAdjustment[]>([]);
  const [discount, setDiscount] = useState(0);
  
  // Calculations
  const totals = useMemo(() => 
    calculateInvoiceTotal(lineItems, adjustments, discount),
    [lineItems, adjustments, discount]
  );
  
  // Actions
  const addLineItem = (item: InvoiceLineItem) => {...};
  const updateLineItem = (id: string, updates: Partial<InvoiceLineItem>) => {...};
  const removeLineItem = (id: string) => {...};
  const addAdjustment = (adjustment: InvoiceAdjustment) => {...};
  
  return { 
    lineItems, adjustments, discount, totals,
    addLineItem, updateLineItem, removeLineItem,
    setDiscount,
  };
}
```

---

## [MVP] Section 4: UI Components

### [MVP-4.1] Page: /accounting/queue

**Fichier:** `app/accounting/page.tsx`

**Layout:**
```typescript
export default function AccountingQueuePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role="accounting" />
      
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header + Stats */}
        <BillingQueueHeader />
        
        {/* Main Content - 3 colonnes */}
        <div className="grid grid-cols-12 gap-6">
          {/* Sidebar gauche - Metrics */}
          <div className="col-span-3">
            <BillingMetrics />
            <BillingFilters />
          </div>
          
          {/* Centre - Queue */}
          <div className="col-span-6">
            <BillingQueueList />
          </div>
          
          {/* Sidebar droite - Détails */}
          <div className="col-span-3">
            <InterventionBillingDetails />
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

### [MVP-4.2] Component: BillingQueueHeader

**Fichier:** `components/accounting/BillingQueueHeader.tsx`

```typescript
function BillingQueueHeader() {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-bold text-slate-900">
        Console Comptable
      </h1>
      
      {/* Quick Stats Bar */}
      <div className="grid grid-cols-4 gap-4 mt-4">
        <StatCard 
          icon="📋"
          label="En attente"
          value={12}
          color="blue"
        />
        <StatCard 
          icon="🔴"
          label="Overdue"
          value={3}
          color="red"
          pulse={true}
        />
        <StatCard 
          icon="💰"
          label="Revenus estimés"
          value="$12,450"
          color="green"
        />
        <StatCard 
          icon="⏱️"
          label="Temps moyen"
          value="3h 24min"
          color="slate"
        />
      </div>
    </div>
  );
}
```

---

### [MVP-4.3] Component: BillingQueueList

**Fichier:** `components/accounting/BillingQueueList.tsx`

```typescript
function BillingQueueList() {
  const { items, loading } = useBillingQueue();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  return (
    <div className="space-y-3">
      {items.map(item => (
        <BillingQueueCard
          key={item.incidentId}
          item={item}
          selected={selectedId === item.incidentId}
          onSelect={() => setSelectedId(item.incidentId)}
        />
      ))}
    </div>
  );
}
```

---

### [MVP-4.4] Component: BillingQueueCard

**Fichier:** `components/accounting/BillingQueueCard.tsx`

**Design:**
```typescript
function BillingQueueCard({ item, selected, onSelect }) {
  return (
    <div 
      className={`
        border rounded-lg p-4 cursor-pointer transition-all
        ${selected ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}
        ${item.isOverdue ? 'border-l-4 border-l-red-500' : ''}
      `}
      onClick={onSelect}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-slate-900">
            {item.incidentId}
          </h3>
          <p className="text-sm text-slate-600">{item.clientCompany}</p>
        </div>
        <TimerBadge 
          timeRemaining={item.timeRemainingMinutes}
          isOverdue={item.isOverdue}
        />
      </div>
      
      {/* Info */}
      <div className="grid grid-cols-3 gap-2 text-xs mb-3">
        <div>
          <span className="text-slate-500">⏱️ Temps:</span>
          <span className="ml-1 font-medium">{formatMinutes(item.billableMinutes)}</span>
        </div>
        <div>
          <span className="text-slate-500">📏 KM:</span>
          <span className="ml-1 font-medium">{item.billableKm} km</span>
        </div>
        <div>
          <span className="text-slate-500">💰 Est:</span>
          <span className="ml-1 font-medium">{formatCurrency(item.estimatedTotalCents)}</span>
        </div>
      </div>
      
      {/* Tech + Date */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>👷 {item.techName}</span>
        <span>📅 {formatDate(item.completedAt)}</span>
      </div>
      
      {/* Fault warning */}
      {item.hasFaultDetermination && (
        <div className="mt-2 text-xs bg-amber-50 border border-amber-200 rounded px-2 py-1 text-amber-800">
          ⚠️ Faute déterminée - Ajustements requis
        </div>
      )}
      
      {/* Actions */}
      <div className="mt-3 flex gap-2">
        <button className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">
          💰 Facturer
        </button>
        <button className="px-3 py-1.5 border border-slate-300 text-slate-700 text-xs rounded hover:bg-slate-50">
          📄 Détails
        </button>
      </div>
    </div>
  );
}
```

---

### [MVP-4.5] Component: InterventionBillingDetails

**Fichier:** `components/accounting/InterventionBillingDetails.tsx`

**Sidebar droite avec onglets:**
```typescript
function InterventionBillingDetails({ incidentId }) {
  const [tab, setTab] = useState<'summary' | 'timeline' | 'media' | 'billing'>('billing');
  
  return (
    <div className="bg-white border border-slate-200 rounded-lg">
      {/* Tabs */}
      <div className="border-b border-slate-200">
        <TabButton active={tab === 'summary'} onClick={() => setTab('summary')}>
          📊 Résumé
        </TabButton>
        <TabButton active={tab === 'timeline'} onClick={() => setTab('timeline')}>
          ⏱️ Timeline
        </TabButton>
        <TabButton active={tab === 'media'} onClick={() => setTab('media')}>
          📹 Médias
        </TabButton>
        <TabButton active={tab === 'billing'} onClick={() => setTab('billing')}>
          💰 Facturation
        </TabButton>
      </div>
      
      {/* Content */}
      <div className="p-4">
        {tab === 'billing' && <BillingTab incidentId={incidentId} />}
        {tab === 'media' && <MediaGalleryTab incidentId={incidentId} />}
        {/* etc. */}
      </div>
    </div>
  );
}
```

---

### [MVP-4.6] Modal: InvoiceGeneratorModal

**Fichier:** `components/accounting/InvoiceGeneratorModal.tsx`

**Full-screen modal avec preview:**
```typescript
function InvoiceGeneratorModal({ incidentId, onClose }) {
  const { lineItems, adjustments, totals, ... } = useInvoiceGenerator(incidentId);
  const [showPreview, setShowPreview] = useState(false);
  
  return (
    <BaseModal size="full" isOpen={true} onClose={onClose}>
      <div className="grid grid-cols-2 gap-6 h-full">
        {/* Gauche - Éditeur */}
        <div className="overflow-y-auto">
          <h2>Lignes de Facturation</h2>
          
          {lineItems.map(item => (
            <InvoiceLineEditor
              key={item.id}
              item={item}
              onUpdate={updateLineItem}
              onRemove={removeLineItem}
            />
          ))}
          
          <button onClick={addCustomLine}>
            + Ajouter Ligne Personnalisée
          </button>
          
          <h2>Ajustements</h2>
          {adjustments.map(adj => (
            <AdjustmentEditor key={adj.id} adjustment={adj} />
          ))}
          
          <DiscountEditor value={discount} onChange={setDiscount} />
          <NotesEditor value={notes} onChange={setNotes} />
        </div>
        
        {/* Droite - Preview Facture */}
        <div className="bg-slate-50 overflow-y-auto">
          <InvoicePreview
            lineItems={lineItems}
            adjustments={adjustments}
            discount={discount}
            totals={totals}
          />
        </div>
      </div>
      
      {/* Actions */}
      <div className="border-t border-slate-200 p-4 flex justify-between">
        <button onClick={onClose}>Annuler</button>
        <div className="flex gap-2">
          <button onClick={saveDraft}>💾 Sauvegarder Brouillon</button>
          <button onClick={generateAndSend}>✅ Générer et Envoyer</button>
        </div>
      </div>
    </BaseModal>
  );
}
```

---

## [MVP] Section 5: Placeholders Dev Mode

### [MVP-5.1] Données de Test (Visible Dev Mode Seulement)

**Dans BillingQueueList:**
```typescript
function BillingQueueList() {
  const showDebugTools = useShowDebugTools();
  const { items, loading } = useBillingQueue();
  
  // Données réelles
  const realItems = items;
  
  // Placeholders pour dev mode
  const placeholderItems = [
    {
      incidentId: 'PLACEHOLDER-001',
      clientCompany: '🧪 Transport ABC Inc. (Test)',
      isOverdue: true,
      timeRemainingMinutes: -120,
      estimatedTotalCents: 85000,
      // ...
    },
    {
      incidentId: 'PLACEHOLDER-002',
      clientCompany: '🧪 Mining Corp (Test)',
      isOverdue: false,
      timeRemainingMinutes: 360,
      estimatedTotalCents: 124000,
      // ...
    },
  ];
  
  // Combine si dev mode, sinon juste real
  const displayItems = showDebugTools 
    ? [...placeholderItems, ...realItems]
    : realItems;
  
  return (
    <>
      {showDebugTools && placeholderItems.length > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-4">
          <p className="text-xs text-purple-800">
            🧪 Mode Dev: {placeholderItems.length} interventions de test affichées
          </p>
        </div>
      )}
      
      <div className="space-y-3">
        {displayItems.map(item => (
          <BillingQueueCard
            key={item.incidentId}
            item={item}
            isPlaceholder={item.incidentId.startsWith('PLACEHOLDER')}
          />
        ))}
      </div>
    </>
  );
}
```

**Badge sur placeholders:**
```typescript
function BillingQueueCard({ item, isPlaceholder }) {
  return (
    <div className={`... ${isPlaceholder ? 'border-purple-300 bg-purple-50/50' : ''}`}>
      {isPlaceholder && (
        <div className="absolute top-2 right-2">
          <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded">
            🧪 TEST
          </span>
        </div>
      )}
      {/* Rest of card */}
    </div>
  );
}
```

---

### [MVP-5.2] Boutons Debug Comptabilité

**Dans BillingQueueHeader:**
```typescript
function BillingQueueHeader() {
  const showDebugTools = useShowDebugTools();
  
  return (
    <>
      {/* Header normal */}
      
      {/* Debug Tools */}
      {showDebugTools && (
        <div className="bg-slate-800 rounded-lg p-4 mt-4">
          <h3 className="text-white font-semibold mb-3">
            🧪 Debug Tools Comptabilité
          </h3>
          <div className="flex flex-wrap gap-2">
            <button className="px-3 py-1 bg-teal-600 text-white text-xs rounded">
              📋 Créer Intervention Test Complétée
            </button>
            <button className="px-3 py-1 bg-purple-600 text-white text-xs rounded">
              💰 Créer Facture Test
            </button>
            <button className="px-3 py-1 bg-blue-600 text-white text-xs rounded">
              📧 Simuler Envoi Email
            </button>
            <button className="px-3 py-1 bg-green-600 text-white text-xs rounded">
              💸 Marquer Comme Payée
            </button>
            <button className="px-3 py-1 bg-red-600 text-white text-xs rounded">
              🗑️ Nettoyer Données Test
            </button>
          </div>
        </div>
      )}
    </>
  );
}
```

---

## [POLISH] Section 6: UX & Polish

### [POLISH-6.1] Animations & Transitions

- Smooth transitions entre onglets
- Cards hover effects
- Timer countdown avec couleurs
- Loading skeletons
- Toast notifications (facture envoyée, etc.)

---

### [POLISH-6.2] Responsiveness Mobile

- Layout adaptatif (colonnes → stacked)
- Touch-optimized buttons
- Swipe gestures pour actions rapides
- Bottom sheet pour détails (mobile)

---

### [POLISH-6.3] Keyboard Shortcuts

```
Ctrl + N → Nouvelle facture
Ctrl + S → Sauvegarder brouillon
Ctrl + Enter → Générer et envoyer
Échap → Fermer modal
↑/↓ → Naviguer queue
```

---

## [INTEGRATION] Section 7: QuickBooks

### [INTEGRATION-7.1] API QuickBooks OAuth

**Fichier:** `lib/services/quickbooks-integration.ts`

```typescript
// OAuth 2.0 setup
authenticateQuickBooks(): Promise<AuthTokens>
refreshToken(): Promise<void>

// Push invoices
pushInvoiceToQuickBooks(invoice): Promise<QBInvoiceId>
syncInvoiceStatus(invoiceId): Promise<QBInvoiceStatus>

// Pull data
pullCustomersFromQuickBooks(): Promise<QBCustomer[]>
pullPaymentsFromQuickBooks(): Promise<QBPayment[]>

// Two-way sync
syncBillingData(): Promise<SyncReport>
```

---

### [INTEGRATION-7.2] Mapping MAD ↔ QuickBooks

**Table:** `quickbooks_mapping`
```sql
CREATE TABLE quickbooks_mapping (
  id TEXT PRIMARY KEY,
  mad_entity_type TEXT, -- 'invoice', 'customer', 'payment'
  mad_entity_id TEXT,
  qb_entity_id TEXT,
  qb_sync_token TEXT,
  last_synced_at TIMESTAMP,
  sync_status TEXT, -- 'synced', 'pending', 'error'
);
```

---

### [INTEGRATION-7.3] UI QuickBooks Settings

**Page:** `/accounting/settings/quickbooks`

```
┌──────────────────────────────────────┐
│ QuickBooks Integration               │
│                                      │
│ Status: ✅ Connecté                  │
│ Company: MAD Services Inc.           │
│ Last Sync: Il y a 5 minutes          │
│                                      │
│ [Déconnecter] [Synchroniser]         │
│                                      │
│ Options:                             │
│ [x] Auto-push factures générées      │
│ [x] Auto-pull paiements              │
│ [ ] Sync clients (one-way QB → MAD) │
│                                      │
│ Sync Interval: [15 minutes ▼]       │
└──────────────────────────────────────┘

Historique Sync:
┌──────────────────────────────────────┐
│ 19/11 15:30 - ✅ 3 factures pushed   │
│ 19/11 15:15 - ✅ 1 paiement pulled   │
│ 19/11 15:00 - ✅ 2 factures pushed   │
└──────────────────────────────────────┘
```

---

## [ADVANCED] Section 8: Features Avancés

### [ADVANCED-8.1] Auto-Génération Factures

**Critères:**
- Pas de faute déterminée
- Temps < estimation × 110%
- Type intervention "standard"

**Flow:**
```
Intervention COMPLETED
  ↓
Check auto-generation criteria
  ↓ SI qualifié
Facture auto-générée (status: 'draft')
  ↓
Queue "approval_pending" pour comptable
  ↓
Comptable review 1-click approve
  ↓
Envoi automatique
```

---

### [ADVANCED-8.2] Collections Management

**Dashboard Collections:**
```
┌──────────────────────────────────────┐
│ 💸 Paiements en Attente (23)         │
│                                      │
│ 🔴 Critique (>45 jours): 2           │
│ 🟡 Relance requise (>30j): 5         │
│ 🟢 Normal (<30j): 16                 │
│                                      │
│ [Envoyer Rappels] [Voir Détails]    │
└──────────────────────────────────────┘
```

**Auto-Rappels:**
- Jour 7: Rappel amical
- Jour 14: Rappel formel
- Jour 21: Avertissement
- Jour 30: Notice finale
- Jour 45: Escalade collections

---

### [ADVANCED-8.3] Analytics Dashboard

**Rapports visuels:**
- Revenus par jour/semaine/mois (graphiques)
- Performance par tech (qui génère le plus de revenus)
- Types interventions les plus profitables
- Analyse temps billable vs non-billable
- Taux de faute par partie (MAD/Tech/Client)
- Temps moyen facturation (objectif <4h)

---

## 📅 Timeline d'Implémentation

### Sprint 1 (3-4 jours) - Infrastructure
- [MVP-1.1] Rôle accounting
- [MVP-1.2] Table invoices
- [MVP-1.3] Billing calculator service
- Tests unitaires calculs

### Sprint 2 (3-4 jours) - API & Hooks
- [MVP-2.1] GET queue
- [MVP-2.2] GET intervention details
- [MVP-2.3] POST create invoice
- [MVP-2.4] POST send invoice
- [MVP-2.5] POST mark paid
- [MVP-3.1-3.3] Hooks

### Sprint 3 (4-5 jours) - UI Components
- [MVP-4.1] Page queue
- [MVP-4.2] Header
- [MVP-4.3] Queue list
- [MVP-4.4] Queue cards
- [MVP-4.5] Details sidebar
- [MVP-4.6] Generator modal

### Sprint 4 (2-3 jours) - Placeholders & Testing
- [MVP-5.1] Placeholders dev mode
- [MVP-5.2] Debug buttons
- Testing end-to-end
- Bug fixes

### Sprint 5 (3-4 jours) - Polish
- [POLISH-6.1] Animations
- [POLISH-6.2] Mobile responsive
- [POLISH-6.3] Keyboard shortcuts
- UX improvements

### Sprint 6 (5-6 jours) - QuickBooks
- [INTEGRATION-7.1] OAuth setup
- [INTEGRATION-7.2] Mapping
- [INTEGRATION-7.3] UI settings
- Testing sync

**Total MVP (Sprints 1-4): 12-16 jours**
**Total avec Polish: 15-20 jours**
**Total avec QuickBooks: 20-26 jours**

---

## 🎨 Design Philosophy

### Principe: "Poka-Yoke pour Comptables"

**Même philosophie que les techs:**
- ❌ Pas de micro-gestion
- ✅ Flow guidé intelligent
- ✅ Auto-calculs (réduire erreurs)
- ✅ Validation contextuelle
- ✅ Timer pour urgence
- ✅ Transparence totale (médias, timeline)

**Zero friction:**
- Auto-remplissage maximum
- Édition en 1-click
- Preview immédiat
- Envoi en 1-click

**Accountability:**
- Timer 24h visible
- Overdue alerts
- Dashboard "Qui Retient Quoi?"
- Audit trail complet

---

## 💭 Observations & Recommandations

### Temps Auto-Calculés
**Fort:** Données GPS + State machine = calculs précis
**Attention:** Validation humaine toujours requise (edge cases)

### Faute Déterminée
**Critique:** Intégration automatique des ajustements
**Bénéfice:** Transparence = zéro argumentation

### Médias Accessibles
**Important:** Comptable peut consulter toutes les preuves
**Pourquoi:** Contestations client, audits, conformité

### PDF vs Données
**MVP:** Générer données structurées suffit
**Phase 2:** PDF professionnel avec template
**Raison:** PDF = nice-to-have, données = must-have

---

## ✅ Checklist Validation Avant Codage

Avant que je code, confirme:

### Workflow
- [ ] Auto-transfert de COMPLETED → billing_pending OK?
- [ ] Timer 24h approprié?
- [ ] Comptable peut éditer tous les montants?
- [ ] Validation/approbation requise ou autonome?

### Features MVP (Phase 1)
- [ ] Queue avec timer + alertes overdue
- [ ] Détails intervention (temps, km, médias)
- [ ] Générateur facture (éditable)
- [ ] Envoi email (futur ou MVP?)
- [ ] Marquer comme payée

### Placeholders
- [ ] Visible seulement en dev mode
- [ ] Badge 🧪 TEST sur cards placeholder
- [ ] Boutons debug pour créer données test

### Design
- [ ] Layout 3 colonnes OK?
- [ ] OU préfères-tu plus simple (juste table + modal)?

---

**Qu'en penses-tu? Prêt pour l'implémentation?** 🚀