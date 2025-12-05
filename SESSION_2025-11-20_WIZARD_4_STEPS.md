# Session 2025-11-20 - Invoice Wizard 4 Étapes

## 🎯 Objectif

Implémenter un processus de facturation en **4 étapes** pour réduire la fatigue cognitive et améliorer la précision.

---

## 🎬 Workflow Complet

```
COMPTABLE CLIQUE "GÉNÉRER FACTURE"
    ↓
┌─────────────────────────────────────────────────────────────────┐
│ MODAL 1: Vérifier Informations (5-10 sec)                       │
│ ✅ Client, Lieu, No Unité, Tech(s), Problème                    │
│ → Tout éditable, rien obligatoire                               │
│ → Bouton: "Suivant: Rapport d'Incident →"                       │
└─────────────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────────────┐
│ MODAL 2: Révision Rapport d'Incident (10-20 sec)                │
│ 📸 Timeline + Médias + Logbook + Notes tech                     │
│ → Transparence totale sur le travail effectué                   │
│ → Bouton: "← Retour" | "Suivant: Facturation →"                │
└─────────────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────────────┐
│ MODAL 3: Lignes de Facturation (10-30 sec)                      │
│ 💰 Éditer montants, quantités, rabais, termes                   │
│ → Shop Supplies 3% recalcule automatiquement ✅                 │
│ → Bouton: "← Retour" | "Aperçu Final →"                        │
└─────────────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────────────┐
│ MODAL 4: Aperçu Final PDF (5-10 sec)                            │
│ 📄 Preview complet style facture professionnelle                │
│ → Résumé complet avant envoi                                    │
│ → Warning: "Sera envoyée à QB + Client + Recevables"            │
│ → Bouton: "← Retour" | "🚀 Facturer & Envoyer"                │
└─────────────────────────────────────────────────────────────────┘
    ↓
[AUTOMATISATIONS BACKEND - MOCKÉES EN TEST]
    ↓
1. ✅ Créer invoice en DB
2. 📤 Push QuickBooks (MOCK - log only)
3. 📄 Générer PDF (MOCK - log only)
4. 📧 Email client (MOCK - log only)
5. 🔄 Transférer Hot Potato → Recevables
6. ⏰ Scheduler rappels selon termes (MOCK - heatmap dashboard)
    ↓
✅ SUCCESS!
```

**Temps total**: 30-70 secondes (cas normal)  
**Réduction fatigue**: Chaque modal = 1 tâche cognitive claire

---

## 📁 Fichiers Créés

### Composants (4 nouveaux)
- ✅ `InvoiceInfoModal.tsx` - Étape 1: Infos client/tech/lieu
- ✅ `InvoiceReportReviewModal.tsx` - Étape 2: Rapport intervention
- ✅ `InvoiceFinalPreviewModal.tsx` - Étape 4: Aperçu final PDF
- ✅ `InvoiceWizard.tsx` - Orchestrateur 4 étapes

### Composants Modifiés
- ✅ `InvoiceGeneratorModal.tsx` - Devient Étape 3, ajout onNext/onBack
- ✅ `BillingQueueCard.tsx` - Utilise InvoiceWizard au lieu du modal direct

### API Endpoints (2 nouveaux)
- ✅ `/api/incidents/[id]/route.ts` - GET incident details
- ✅ `/api/incidents/[id]/report/route.ts` - GET rapport complet (timeline, médias)
- ✅ `/api/accounting/invoice/finalize/route.ts` - POST finalisation complète (MOCK)

### Schema DB
- ✅ `db/schema.ts` - Ajout champs à table `invoice`:
  - `intervention_location`
  - `unit_number`
  - `problem_description`
  - `tech_names`
  - `intervention_date`
  - `discount_cents`
  - `generated_at`
  - `due_date`
  - `email_sent_at`
  - `quickbooks_synced_at`

### Scripts
- ✅ `scripts/add-invoice-fields.ts` - Migration champs invoice

---

## 🎓 Patterns Implémentés

### 1. Wizard Multi-Step
```typescript
const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
const [invoiceInfo, setInvoiceInfo] = useState<InvoiceInfoData | null>(null);
const [billingData, setBillingData] = useState<BillingData | null>(null);

// Chaque modal reçoit:
// - onBack: () => setStep(step - 1)
// - onNext: (data) => { saveData(data); setStep(step + 1); }
```

### 2. Progressive Disclosure
- Chaque étape affiche seulement ce qui est pertinent
- Pas de scroll vertical excessif
- Navigation claire (← Retour | Suivant →)

### 3. Data Snapshot
```typescript
// Les données de l'incident sont COPIÉES dans invoice
// Modifications ne touchent PAS l'incident original
// Permet corrections sans affecter données tech
```

### 4. Mock Integrations
```typescript
// Phase de test: Toutes les intégrations sont mockées
console.log('📤 [MOCK] Pushing to QuickBooks...');
console.log('📧 [MOCK] Sending email...');
console.log('✅ Success (mocked)');

// Plus tard: Remplacer par vraies API calls
```

---

## 🧪 Test du Wizard 4 Étapes

### Étape 1: Infos
1. Cliquer "Générer Facture" sur un incident
2. Modal 1 s'ouvre avec infos pré-remplies
3. Modifier "David Chasse" → "Ricky Martin"
4. Modifier titre → "Lead Singer" 😄
5. Cliquer "Suivant: Rapport d'Incident →"

### Étape 2: Rapport
1. Modal 2 s'ouvre
2. Voir timeline (Assessment, Diagnostic, Réparation, Finalisation)
3. Voir médias (si disponibles)
4. Voir logbook entries
5. Cliquer "Suivant: Facturation →"

### Étape 3: Facturation
1. Modal 3 s'ouvre avec bandeau bleu (résumé infos)
2. Voir 4-5 lignes auto-générées
3. Modifier une quantité
4. Shop Supplies 3% recalcule ✅
5. Cliquer "Aperçu Final →"

### Étape 4: Preview
1. Modal 4 s'ouvre avec aperçu PDF
2. Voir toutes les infos formatées
3. Voir warning automatisations
4. Cliquer "🚀 Facturer & Envoyer"

### Résultat
```
✅ Invoice créée en DB
✅ Logs dans terminal serveur:
   - QuickBooks push (mocked)
   - PDF generation (mocked)
   - Email send (mocked)
   - Hot Potato transfer
   - Reminders scheduled (mocked)
```

---

## 📊 Mock Intégrations

### QuickBooks (Phase Test)
```typescript
console.log('📤 [MOCK] QuickBooks Push');
console.log('   Customer:', clientCompany);
console.log('   Total:', totalCents / 100);
console.log('   Terms:', termsNet);
console.log('   ✅ Success (logged only)');
```

**Plus tard**:
```typescript
const response = await fetch('https://api.quickbooks.com/v3/invoice', {
  headers: { Authorization: `Bearer ${accessToken}` },
  body: JSON.stringify({ customer, lineItems, terms }),
});
```

### Email Client (Phase Test)
```typescript
console.log('📧 [MOCK] Email Send');
console.log('   To:', clientEmail);
console.log('   Subject: Facture ' + invoiceNumber);
console.log('   PDF: attached');
console.log('   ✅ Success (logged only)');
```

**Plus tard** (via QuickBooks ou Nodemailer):
```typescript
// Option A: QuickBooks send email
await quickbooks.invoice.sendEmail(invoiceId);

// Option B: Direct email
await sendEmail({
  to: clientEmail,
  subject: 'Facture ' + invoiceNumber,
  attachments: [{ filename: 'facture.pdf', path: pdfUrl }],
});
```

### PDF Generation (Phase Test)
```typescript
console.log('📄 [MOCK] PDF Generation');
console.log('   Template: invoice-template');
console.log('   Output: /invoices/FAC-2025-XXXXX.pdf');
console.log('   ✅ Success (logged only)');
```

**Plus tard**:
```typescript
import { renderToString } from 'react-dom/server';
import puppeteer from 'puppeteer';

const html = renderToString(<InvoiceTemplate data={invoiceData} />);
const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.setContent(html);
const pdf = await page.pdf();
```

### Rappels Paiement (Dashboard Heatmap)
**Au lieu de cron jobs**, un **Dashboard Recevables** avec:

```
DASHBOARD RECEVABLES (Console dédiée)
─────────────────────────────────────
Tri par priorité (heatmap code couleur):

🔴 CRITIQUE (J+14 overdue)
   - Facture #1234 - Client A - $1,250 - Overdue 18 jours
   - Facture #5678 - Client B - $850 - Overdue 21 jours

🟠 URGENT (J+1 à J+7 overdue)
   - Facture #9012 - Client C - $620 - Overdue 3 jours
   
🟡 DUE SOON (J-3 à J+0)
   - Facture #3456 - Client D - $990 - Échéance demain
   
🟢 NORMAL (>J-3)
   - Facture #7890 - Client E - $450 - Échéance dans 12 jours

Actions disponibles:
- 📧 Envoyer rappel
- 💰 Marquer comme payée
- 📞 Appeler client
- 🔄 Ajuster termes
```

---

## 🚀 Prochaines Étapes

### Immédiat (Test)
1. ✅ Rafraîchir la page
2. ✅ Activer Dev Mode (Super Admin)
3. ✅ Cliquer "Générer Facture"
4. ✅ Naviguer les 4 étapes
5. ✅ Vérifier les logs dans le terminal

### Court Terme (Sprint 4)
1. Implémenter extraction médias (photos/vidéos dans Modal 2)
2. Améliorer timeline (icônes, couleurs)
3. PDF template simple mais joli
4. QuickBooks OAuth setup

### Moyen Terme (Sprint 5)
1. Console Recevables (heatmap dashboard)
2. Email templates HTML
3. QuickBooks real integration
4. PDF professionnel brandé

---

## ✅ Validation

### Checklist
- [x] 4 modals créés
- [x] Wizard orchestration
- [x] API endpoints (GET incident, GET report, POST finalize)
- [x] Schema DB étendu
- [x] Shop Supplies 3% recalcule auto
- [x] Mock integrations avec logs détaillés
- [ ] Tests UI/UX (à faire)
- [ ] Navigation entre étapes (à tester)
- [ ] Génération facture end-to-end (à tester)

---

**Status**: Architecture 4 étapes complète, prête à tester! 🎉

**Action**: Rafraîchis la page et teste le wizard complet!
