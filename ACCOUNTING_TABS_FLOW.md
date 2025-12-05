# 💰 Console Comptable - Onglets Facturation / Recevables

## 🎯 Concept

**Avant**: 2 users différents (Comptable → Recevables)  
**Maintenant**: 1 user, 2 onglets (Facturation / Recevables)

**Raison**: PME = même personne fait tout. Plus tard, on pourra séparer avec roles granulaires.

---

## 🔄 Flow Complet

```
┌─────────────────────────────────────────────────────────────┐
│  Tech termine intervention (ARRIVE_AT_BASE)                  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Auto Transfer
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Console Comptable - Onglet "💰 Facturation"                │
│  - Stage: billing_pending                                   │
│  - Holder: accounting                                       │
│  - SLA: 24h                                                 │
│  - Action: Générer facture (Wizard 4 étapes)               │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Comptable génère facture
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Console Comptable - Onglet "📋 Recevables"                 │
│  - Stage: client_payment_pending                            │
│  - Holder: accounting (même user!)                          │
│  - SLA: Net 10/30/60 jours                                  │
│  - Action: Marquer comme payée                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Client paie
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Paiement enregistré                                         │
│  - Invoice.status = 'paid'                                  │
│  - Responsibility.handoffAt = NOW                           │
│  - Cycle Hot Potato terminé ✅                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎨 UI Console Comptable

### Tabs

```
┌────────────────────────────────────────────────┐
│  [💰 Facturation (3)]  [📋 Recevables (2)]    │
└────────────────────────────────────────────────┘
```

### Onglet Facturation
**Affiche**: Interventions avec `stage = 'billing_pending'`

**Actions**:
- ✅ Générer facture (Wizard 4 étapes)
- ✅ Snooze (repousser)
- ✅ Voir détails intervention

**Métriques**:
- Total à facturer
- En retard (SLA dépassé)
- Urgent (< 4h restantes)

---

### Onglet Recevables
**Affiche**: Interventions avec `stage = 'client_payment_pending'`

**Actions**:
- ✅ Marquer comme payée (modal)
- ⏳ Envoyer rappel (futur)
- ✅ Voir détails facture

**Métriques**:
- Total en attente
- Paiements en retard
- Paiements urgents (proche échéance)

---

## 📂 Fichiers Modifiés

### 1. BillingQueueClient.tsx
**Changements**:
- ✅ Ajout state `activeTab: 'billing' | 'receivables'`
- ✅ Filtrage items par stage
- ✅ Métriques par onglet
- ✅ Badges count
- ✅ Tabs UI avec styling

**Lignes ajoutées**: ~70

---

### 2. API finalize route.ts
**Changements**:
- ✅ Fix bug critique: `'receivables'` → `'accounting'`
- ✅ Logs améliorés
- ✅ Stage reste `'client_payment_pending'`

**Ligne 160**:
```typescript
// ❌ AVANT
currentHolderRole: 'receivables'

// ✅ APRÈS
currentHolderRole: 'accounting'
```

---

### 3. ReceivablesActions.tsx (NOUVEAU)
**Features**:
- ✅ Composant actions Recevables
- ✅ Bouton "Marquer comme payée"
- ✅ Modal avec formulaire
- ✅ Méthode paiement (virement, chèque, etc.)
- ✅ Référence paiement
- ✅ Notes
- ✅ Status badge (overdue/normal)

**Lignes**: ~200

---

## 🔑 Concepts Clés

### Stage vs Role

**Role** (qui tu es):
- `tech` - Technicien
- `dispatcher` - Répartiteur
- `accounting` - Comptable
- `admin` - Administrateur

**Stage** (où l'incident est dans le process):
- `billing_pending` - À facturer
- `client_payment_pending` - Facture envoyée, attente paiement
- `completed` - Paiement reçu, cycle terminé

**Mapping**:
```
User.role = 'accounting'
  ↓
Responsibility.stage = 'billing_pending'
  → Affiche dans onglet "Facturation"
  
Responsibility.stage = 'client_payment_pending'
  → Affiche dans onglet "Recevables"
```

---

### Même User, Différents Onglets

**Avantage PME**:
- ✅ Pas besoin de 2 logins
- ✅ Voir tout dans 1 interface
- ✅ Switch rapide entre onglets
- ✅ Aucune confusion "à qui c'est assigné?"

**Évolution future**:
Quand l'entreprise grandit, on peut créer:
- Role `receivables` (nouveau)
- User "Marie Recevables"
- Stage `client_payment_pending` transfert à Marie
- Onglet disparaît pour comptable principal

**Configuration**:
```typescript
// Dans settings (futur)
{
  separateReceivablesRole: boolean, // false = même user, true = user différent
  receivablesUserId?: string        // si true, quel user
}
```

---

## 🧪 Test Flow E2E

### 1. Créer Incident Completed

```bash
npm exec tsx scripts/seed-test-incidents.ts
```

Ou compléter une vraie intervention via UI tech.

---

### 2. Vérifier Onglet Facturation

1. Login comme accounting
2. Aller `/accounting`
3. Voir onglet "💰 Facturation" actif
4. Badge count `(X)` visible
5. Voir incident dans liste

---

### 3. Générer Facture

1. Cliquer sur incident
2. Compléter Wizard 4 étapes
3. Confirmer génération

**Résultat attendu**:
- ✅ Facture créée en DB
- ✅ Incident disparaît de "Facturation"
- ✅ Incident apparaît dans "Recevables"

---

### 4. Vérifier Onglet Recevables

1. Cliquer onglet "📋 Recevables"
2. Badge count mis à jour
3. Voir incident facturé
4. Badge status: "⏱️ En attente" ou "🔴 En retard"

---

### 5. Marquer Comme Payée

1. Cliquer sur incident
2. Voir actions Recevables dans détails
3. Cliquer "✅ Marquer comme payée"
4. Remplir modal:
   - Méthode: Virement
   - Référence: "TRX-12345"
   - Notes: "Paiement reçu"
5. Confirmer

**Résultat attendu**:
- ✅ Invoice.status = 'paid'
- ✅ Incident disparaît de Recevables
- ✅ Cycle Hot Potato terminé
- ✅ Alert success visible

---

## 📊 Métriques Dashboard

### Par Onglet

**Facturation**:
```
Total: X interventions
En retard: Y (SLA 24h dépassé)
Urgent: Z (< 4h restantes)
```

**Recevables**:
```
Total: X factures
En retard: Y (après échéance)
Urgent: Z (échéance < 3 jours)
```

### Calcul Urgence

**Facturation**:
```typescript
const slaHours = 24;
const elapsed = (now - receivedAt) / 1000 / 60 / 60;
const remaining = slaHours - elapsed;

if (remaining < 0) urgency = 'overdue';
else if (remaining < 4) urgency = 'high';
else if (remaining < 12) urgency = 'medium';
else urgency = 'low';
```

**Recevables**:
```typescript
const dueDate = invoice.dueDate;
const daysUntilDue = (dueDate - now) / 1000 / 60 / 60 / 24;

if (daysUntilDue < 0) urgency = 'overdue';
else if (daysUntilDue < 3) urgency = 'high';
else if (daysUntilDue < 7) urgency = 'medium';
else urgency = 'low';
```

---

## 🎯 Actions Par Onglet

### Facturation

| Action | Status | Notes |
|--------|--------|-------|
| Générer facture | ✅ | Wizard 4 étapes |
| Snooze | ✅ | Repousser de X jours |
| Voir détails | ✅ | Info intervention |
| Preview facture | ✅ | Avant génération |

### Recevables

| Action | Status | Notes |
|--------|--------|-------|
| Marquer payée | ✅ | Modal avec formulaire |
| Envoyer rappel | ⏳ | Email automatique (Sprint 4) |
| Voir facture PDF | ⏳ | Télécharger/preview (Sprint 4) |
| Ajuster termes | ⏳ | Prolonger échéance (Sprint 4) |

---

## 🚀 Évolution Future

### Phase 1 (Actuelle) - PME
- ✅ 1 user accounting
- ✅ 2 onglets (Facturation / Recevables)
- ✅ Switch manuel entre onglets

### Phase 2 - Croissance
- ⏳ Settings: Séparer roles?
- ⏳ Si oui: Créer user avec role 'receivables'
- ⏳ Auto-assign stage client_payment_pending → receivables user
- ⏳ Comptable ne voit plus onglet Recevables

### Phase 3 - Entreprise
- ⏳ Équipe Recevables (multiple users)
- ⏳ Round-robin assignment
- ⏳ Dashboard Recevables dédié
- ⏳ Automatisations rappels
- ⏳ Intégrations ERP

---

## 💡 Design Decisions

### Pourquoi Onglets dans Même Console?

**Pour PME**:
1. ✅ Simplicité - 1 interface, 1 login
2. ✅ Rapidité - Pas de navigation entre pages
3. ✅ Visibilité - Voir counts en un coup d'œil
4. ✅ Flexibilité - Même personne peut faire les 2

**Alternative rejetée**: 2 pages séparées `/accounting/billing` + `/accounting/receivables`  
**Raison**: Trop de navigation, confusion "où suis-je?"

---

### Pourquoi Stage au lieu de Nouveau Role?

**Avantages**:
1. ✅ Pas de migration DB requise
2. ✅ Role 'accounting' existe déjà
3. ✅ Stage indique process, pas identité
4. ✅ Facile à séparer plus tard

**Code**:
```typescript
// Filtrage simple
const billingItems = items.filter(i => i.stage === 'billing_pending');
const receivablesItems = items.filter(i => i.stage === 'client_payment_pending');

// Évolution future
if (settings.separateReceivablesRole) {
  // Transfer à user receivables
  transferResponsibility({
    toUserId: receivablesUser.id,
    toRole: 'receivables',
    stage: 'client_payment_pending'
  });
}
```

---

## ✅ Checklist Implémentation

### Backend
- [x] Fix bug 'receivables' → 'accounting'
- [x] API mark-paid gère transfert completed
- [x] Logs améliorés finalize

### Frontend
- [x] Tabs Facturation / Recevables
- [x] Filtrage items par stage
- [x] Métriques par onglet
- [x] Badges count
- [x] ReceivablesActions component
- [x] Modal mark-paid

### Testing
- [ ] Test switch onglets
- [ ] Test génération facture → switch onglet
- [ ] Test mark-paid → disparaît
- [ ] Test counts corrects

---

**Date**: 2025-11-20  
**Auteur**: Memex AI  
**Status**: ✅ Implémenté
