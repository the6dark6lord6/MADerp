# 🧪 Test Console Comptable - Onglets

## ✅ Ce Qui A Été Fait

### Modifications
1. **Console Comptable** - Ajout onglets Facturation / Recevables
2. **Fix bug critique** - 'receivables' → 'accounting'
3. **Nouveau composant** - ReceivablesActions pour marquer comme payée

---

## 🧪 Comment Tester

### 1. Accéder à la Console
```
URL: http://localhost:3000/accounting
Login: User avec role 'accounting', 'admin', ou 'superadmin'
```

---

### 2. Vérifier Onglets

Tu devrais voir:
```
┌────────────────────────────────────────────┐
│  [💰 Facturation (X)]  [📋 Recevables (Y)] │
└────────────────────────────────────────────┘
```

**Badges count**:
- Facturation: Nombre d'interventions à facturer
- Recevables: Nombre de factures en attente paiement

---

### 3. Onglet Facturation

**Ce que tu vois**:
- Liste interventions avec `stage = billing_pending`
- Cartes avec infos client, temps écoulé, SLA
- Métriques: Total, En retard, Urgent

**Actions disponibles**:
- Générer facture (Wizard 4 étapes)
- Snooze
- Voir détails

**Test**:
1. ✅ Cliquer sur intervention
2. ✅ Générer facture via wizard
3. ✅ **Résultat attendu**: Intervention disparaît de Facturation, apparaît dans Recevables

---

### 4. Onglet Recevables

**Ce que tu vois**:
- Liste factures avec `stage = client_payment_pending`
- Cartes avec infos facture, montant, échéance
- Status: "⏱️ En attente" ou "🔴 En retard"

**Actions disponibles**:
- Marquer comme payée
- (Envoyer rappel - futur)

**Test**:
1. ✅ Cliquer sur facture
2. ✅ Dans détails, voir actions Recevables
3. ✅ Cliquer "✅ Marquer comme payée"
4. ✅ Remplir modal:
   - Méthode: Virement bancaire
   - Référence: "TRX-TEST-001"
   - Notes: "Test paiement"
5. ✅ Confirmer
6. ✅ **Résultat attendu**: 
   - Alert success
   - Facture disparaît de Recevables
   - Invoice.status = 'paid' en DB

---

### 5. Vérifier Flow Complet E2E

#### Étape 1: Créer incident completed
```bash
npm exec tsx scripts/seed-test-incidents.ts
```

Ou compléter une vraie intervention via UI tech.

#### Étape 2: Vérifier apparition Facturation
1. Refresh console comptable
2. Onglet "Facturation" devrait avoir badge (1)
3. Voir incident dans liste

#### Étape 3: Générer facture
1. Cliquer sur incident
2. Wizard Info → Rapport → Facturation → Preview
3. Confirmer génération

#### Étape 4: Vérifier switch vers Recevables
1. **Automatique**: Incident disparaît de Facturation
2. Badge Facturation: (0)
3. Badge Recevables: (1)
4. Cliquer onglet Recevables
5. Voir facture générée

#### Étape 5: Marquer comme payée
1. Cliquer sur facture
2. Modal "Marquer comme payée"
3. Remplir et confirmer
4. Facture disparaît
5. Badge Recevables: (0)

---

## ✅ Checklist Test

### Visuel
- [ ] Onglets visibles et cliquables
- [ ] Badges count corrects
- [ ] Onglet actif = bleu
- [ ] Onglet inactif = gris
- [ ] Switch instantané

### Facturation
- [ ] Liste interventions à facturer
- [ ] Métriques correctes
- [ ] Wizard génération fonctionne
- [ ] Après génération → switch vers Recevables

### Recevables
- [ ] Liste factures en attente
- [ ] Status badge visible (overdue/normal)
- [ ] Modal mark-paid s'ouvre
- [ ] Formulaire complet
- [ ] Submit fonctionne
- [ ] Facture disparaît après paiement

### Métriques
- [ ] Total correct
- [ ] En retard (count overdue)
- [ ] Urgent (count high urgency)
- [ ] Revenue estimé

### Edge Cases
- [ ] Aucune intervention → message vide
- [ ] Switch onglet réinitialise sélection
- [ ] Refresh automatique (1 min)
- [ ] Erreurs API gérées gracefully

---

## 🐛 Troubleshooting

### Erreur "NaN for children"
**Fix**: Déjà corrigé. Métriques maintenant incluent tous les champs requis.

### Onglet vide
**Cause**: Aucune intervention dans ce stage  
**Solution**: Créer test data ou compléter flow E2E

### Badge count incorrect
**Cause**: Filtrage stage ne correspond pas  
**Vérifier**: 
```bash
npm exec tsx scripts/check-responsibilities.ts
```

### Modal ne s'ouvre pas
**Cause**: Erreur JS dans console  
**Solution**: F12 → Console → Voir erreur

---

## 📊 Données de Test

### Script pour populate DB
```bash
# Créer 10 incidents dont certains completed
npm exec tsx scripts/seed-test-incidents.ts

# Vérifier transfert billing
npm exec tsx scripts/test-billing-transfer.ts

# Vérifier responsibilities
npm exec tsx scripts/check-responsibilities.ts
```

### Vérifier API directement
```bash
# Liste billing queue
curl http://localhost:3000/api/accounting/queue?status=all

# Marquer comme payée
curl -X POST http://localhost:3000/api/accounting/invoice/[ID]/mark-paid \
  -H "Content-Type: application/json" \
  -d '{"paymentMethod":"wire","paymentReference":"TEST"}'
```

---

## 🎯 Résultats Attendus

### Avant Génération Facture
```
Facturation: (1)    ← Intervention s2tqJ5Hhe295_lE1PB1mH
Recevables: (0)
```

### Après Génération Facture
```
Facturation: (0)
Recevables: (1)     ← Facture FAC-2025-XXXXX
```

### Après Paiement
```
Facturation: (0)
Recevables: (0)
```

### En DB
```sql
-- Avant génération
SELECT stage FROM responsibility_chain WHERE incidentId = 'xxx';
→ billing_pending

-- Après génération
SELECT stage FROM responsibility_chain WHERE incidentId = 'xxx';
→ client_payment_pending

-- Après paiement
SELECT handoffAt FROM responsibility_chain WHERE incidentId = 'xxx';
→ [timestamp] (not null = completed)
```

---

## 💡 Notes

### Différence Facturation vs Recevables

**Facturation**:
- **Stage**: `billing_pending`
- **Action**: Créer facture
- **SLA**: 24h
- **Output**: Facture générée + envoyée client

**Recevables**:
- **Stage**: `client_payment_pending`
- **Action**: Suivre paiement
- **SLA**: Net 10/30/60 jours (selon termes)
- **Output**: Paiement enregistré

### Même User, Différents Onglets

- ✅ Pas besoin de 2 logins
- ✅ Tout dans 1 interface
- ✅ Switch rapide
- ✅ Visibilité complète

**Évolution future**: Séparer en 2 roles si nécessaire (settings).

---

## 📚 Docs Connexes

- `ACCOUNTING_TABS_FLOW.md` - Flow complet expliqué
- `BILLING_TRANSFER_E2E.md` - Backend transfert auto
- `TEST_WIZARD_NOW.md` - Tester wizard facturation

---

**Date**: 2025-11-20  
**Status**: ✅ Prêt à tester  
**URL**: http://localhost:3000/accounting

🚀 **GO!**
