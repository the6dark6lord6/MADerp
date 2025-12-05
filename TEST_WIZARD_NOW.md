# 🧪 TEST WIZARD 4 ÉTAPES - Guide Rapide

**Date**: 2025-11-20  
**Feature**: Invoice Wizard 4 étapes  
**Status**: Prêt à tester

---

## 🚀 Quick Start

### 1. Activer Dev Mode
```
http://localhost:3000/super-admin
→ Toggle "Mode Développement" ON
```

### 2. Ouvrir Console Comptable
```
http://localhost:3000/accounting
→ Tu devrais voir 11 incidents (10 test + 1 vrai)
```

### 3. Tester le Wizard
Cliquer "Générer Facture" sur un incident

---

## 📋 Checklist Tests

### ÉTAPE 1: Vérifier Informations ✅

**Ce que tu dois voir**:
- [x] Modal s'ouvre avec titre "Vérifier Informations - Étape 1/4"
- [x] 6 champs pré-remplis:
  - Client (ex: "Garage Pro-Tech")
  - Lieu (ex: "123 Rue Test 3, Montréal, QC")
  - No d'Unité (vide, éditable)
  - Technicien(s): "David Chasse, Technicien"
  - Nature problème (ex: "Courroie serpentine simple")
  - Date intervention (affichée)
- [x] Bouton "+ Ajouter technicien" fonctionne
- [x] Bouton "🗑️" pour retirer un tech fonctionne
- [x] Tout est éditable
- [x] Footer: "Annuler" | "Suivant: Rapport d'Incident →"

**Test à faire**:
- [ ] Modifier le nom du tech: "David Chasse" → "Ricky Martin"
- [ ] Modifier le titre: "Technicien" → "Lead Singer" 😄
- [ ] Ajouter un 2e tech: "Jane Smith, Electro Mechanical Specialist"
- [ ] Cliquer "Suivant →"

---

### ÉTAPE 2: Révision Rapport ✅

**Ce que tu dois voir**:
- [x] Modal s'ouvre avec titre "Révision Rapport - Étape 2/4"
- [x] Section Timeline avec 4 phases:
  - Assessment (X min)
  - Diagnostic (X min)
  - Réparation (X min)
  - Finalisation (X min)
- [x] Section Médias (si disponibles, sinon vide)
- [x] Section Logbook Entries (liste chronologique)
- [x] Section Notes du Technicien
- [x] Footer: "← Retour" | "Suivant: Facturation →"

**Test à faire**:
- [ ] Vérifier que les durées correspondent
- [ ] Cliquer sur un média (si disponible) → Lightbox
- [ ] Cliquer "← Retour" → Retour à l'étape 1
- [ ] Vérifier que tes modifications sont conservées
- [ ] Cliquer "Suivant →"

---

### ÉTAPE 3: Lignes de Facturation ✅

**Ce que tu dois voir**:
- [x] Modal s'ouvre avec titre "Générer Facture - Étape 3/4"
- [x] Bandeau bleu en haut avec résumé:
  - Client: Garage Pro-Tech
  - Lieu: 123 Rue Test 3...
  - Technicien(s): Ricky Martin, Lead Singer • Jane Smith, Electro Mechanical Specialist
  - Unité: (si rempli)
- [x] 4-5 lignes de facturation:
  - Main-d'œuvre sur place (Xh @ $135)
  - Temps de déplacement (Xh @ $135) - si >0
  - Déplacement (X km @ $1.50)
  - Shop Supplies 3%
  - Frais Service $100 ou $175
- [x] Footer: "← Retour" | "Annuler" | "Aperçu Final →"

**Test à faire**:
- [ ] Modifier quantité Main-d'œuvre: 1h → 2h
- [ ] Vérifier que Shop Supplies recalcule: $X → $Y ✅
- [ ] Décocher une ligne → Total change
- [ ] Re-cocher → Total revient
- [ ] Ajouter rabais 10% → Total change
- [ ] Cliquer "← Retour" → Retour à l'étape 2
- [ ] Cliquer "Aperçu Final →"

---

### ÉTAPE 4: Aperçu Final ✅

**Ce que tu dois voir**:
- [x] Modal s'ouvre avec titre "Aperçu Final - Étape 4/4"
- [x] Preview style PDF professionnel:
  - Header: MAD SERVICES
  - Facturé à: Client info
  - Termes: Net 30, Échéance: XX déc. 2025
  - Intervention: Tech(s), Lieu, Problème, Date
  - Tableau lignes de facturation
  - Totaux (Sous-total, TPS, TVQ, TOTAL)
  - Notes (si présentes)
- [x] Warning orange:
  - "Cette facture sera automatiquement:"
  - ✓ Créée dans QuickBooks
  - ✓ Envoyée par email au client
  - ✓ Transférée aux Recevables
  - ✓ Ajoutée au calendrier de rappels
  - 💡 "Pendant phase test, ces actions sont mockées"
- [x] Footer: "← Retour" | "🚀 Facturer & Envoyer"

**Test à faire**:
- [ ] Vérifier que TOUTES les infos sont présentes
- [ ] Vérifier que les techs affichent "Ricky Martin, Lead Singer"
- [ ] Vérifier les montants corrects
- [ ] Cliquer "← Retour" → Retour à l'étape 3
- [ ] Cliquer "🚀 Facturer & Envoyer"

---

### RÉSULTAT FINAL: Génération ✅

**Ce qui devrait se passer**:
1. Modal se ferme
2. **Terminal serveur affiche les logs**:
```
🚀 ========== FINALIZING INVOICE ==========
📋 Incident: gNyO8d-PEhUSWhk2n2OHx
👤 Client: Garage Pro-Tech
👨‍🔧 Tech(s): Ricky Martin, Lead Singer • Jane Smith, Electro...
📍 Lieu: 123 Rue Test 3, Montréal, QC
💰 Montants:
   Sous-total: 339.48 $
   TPS: 16.97 $
   TVQ: 33.86 $
   TOTAL: 390.31 $

📝 Step 1: Creating invoice in DB...
   Invoice ID: abc123
   Invoice #: FAC-2025-XXXXX
   ✅ Invoice created in DB

📤 Step 2: Pushing to QuickBooks (MOCK)...
   [MOCK] API Call: POST /quickbooks/invoice
   ✅ QuickBooks push mocked

📄 Step 3: Generating PDF (MOCK)...
   ✅ PDF generation mocked

📧 Step 4: Sending email to client (MOCK)...
   ✅ Email send mocked

🔄 Step 5: Transferring Hot Potato to Receivables...
   ✅ Responsibility transferred
   Deadline: Net 30 (30 jours)

⏰ Step 6: Scheduling payment reminders (MOCK)...
   [MOCK] Reminder J-7: Warning
   [MOCK] Reminder J-3: Due soon
   [MOCK] Reminder J+1: Overdue
   ✅ Reminders scheduled (mock)

✅ ========== INVOICE FINALIZED ==========
```

3. Page se rafraîchit
4. L'incident **disparaît** de la queue billing (transféré aux recevables)

---

## 🐛 Troubleshooting

### Modal ne s'ouvre pas
- Check console browser (F12) pour erreurs
- Check terminal serveur pour erreurs API

### Données ne chargent pas (Étape 1)
- Check `/api/incidents/[id]` dans Network tab
- Vérifier que l'incident existe en DB

### Rapport vide (Étape 2)
- Normal si pas de médias/logbook
- Timeline devrait quand même s'afficher
- Check `/api/incidents/[id]/report` dans Network tab

### Shop Supplies ne recalcule pas (Étape 3)
- Vérifier que la ligne a `metadata.isAutoCalculated = true`
- Check console pour warnings React

### Génération échoue (Étape 4)
- Check terminal serveur pour l'erreur exacte
- Vérifier que tous les champs requis sont présents

---

## 📊 Validation Complète

### Flow End-to-End
- [ ] Étape 1 → Étape 2 fonctionne
- [ ] Étape 2 → Étape 3 fonctionne
- [ ] Étape 3 → Étape 4 fonctionne
- [ ] Étape 4 → Génération fonctionne

### Navigation Retour
- [ ] Étape 2 → Étape 1 (← Retour)
- [ ] Étape 3 → Étape 2 (← Retour)
- [ ] Étape 4 → Étape 3 (← Retour)
- [ ] Modifications conservées

### Data Persistence
- [ ] Info modifiées à l'étape 1 apparaissent à l'étape 3
- [ ] Montants modifiés à l'étape 3 apparaissent à l'étape 4
- [ ] Bouton Retour conserve les changements

### Automatisations
- [ ] Logs détaillés dans terminal
- [ ] Invoice créée en DB
- [ ] Responsibility chain updated (→ recevables)
- [ ] Aucune erreur

---

## ✅ Success Criteria

Le test est réussi si:
1. ✅ Les 4 modals s'ouvrent sans erreur
2. ✅ Navigation avant/arrière fonctionne
3. ✅ Données modifiées sont conservées
4. ✅ Génération finale crée invoice en DB
5. ✅ Logs montrent toutes les étapes mockées
6. ✅ Incident disparaît de la queue comptable

---

## 🎉 Prochaine Session

Une fois les tests validés:
1. Implémenter extraction médias (Modal 2)
2. Améliorer UI/UX (animations, loading states)
3. QuickBooks OAuth (vrai push)
4. PDF template professionnel
5. Console Recevables (heatmap dashboard)

---

**🚀 GO! Teste maintenant et dis-moi ce qui se passe!**

**URL**: http://localhost:3000/accounting

**Dev Mode**: http://localhost:3000/super-admin (activer toggle)
