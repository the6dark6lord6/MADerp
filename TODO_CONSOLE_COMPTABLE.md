# TODO - Console Comptable

## 🎯 Sprint 3 - Finalisation (En cours - 85% → 100%)

### Tests Critiques (Priorité 1)
- [ ] **Tester Modal Invoice Generator avec vraies données**
  - Ouvrir console comptable: http://localhost:3000/accounting
  - Cliquer "Générer Facture" sur incident `s2tqJ5Hhe295_lE1PB1mH`
  - Vérifier que les données chargent (pas de placeholder)
  - Valider les 4 lignes auto-générées:
    - [ ] Main-d'œuvre (temps réel de l'incident)
    - [ ] Déplacement (km GPS réel)
    - [ ] Shop Supplies 3% (recalcul dynamique)
    - [ ] Frais Service $100 jour / $175 nuit (basé sur heure intervention)

- [ ] **Vérifier calculs de facturation**
  - [ ] Temps billable = temps réel des phases (assessment + diagnostic + repair + finalization)
  - [ ] Km billable = distance GPS réelle calculée (Haversine)
  - [ ] Shop Supplies = 3% de (main-d'œuvre + déplacement)
  - [ ] Frais service correct selon heure:
    - 7h-19h = $100 (jour)
    - 19h01-6h59 = $175 (nuit)
  - [ ] TPS = 5% du sous-total
  - [ ] TVQ = 9.975% du sous-total
  - [ ] Total = Sous-total + TPS + TVQ

- [ ] **Tester workflow complet**
  - [ ] Éditer une ligne (changer quantité/prix)
  - [ ] Décocher une ligne (ne pas l'inclure)
  - [ ] Vérifier recalcul Shop Supplies dynamique
  - [ ] Ajouter une ligne personnalisée
  - [ ] Ajuster rabais (%)
  - [ ] Changer termes de paiement (Net 30, Net 60, etc.)
  - [ ] Ajouter notes
  - [ ] Générer la facture
  - [ ] Vérifier que l'incident disparaît de la queue
  - [ ] Vérifier que la facture est créée dans la DB

### Edge Cases (Priorité 2)
- [ ] **Incident sans GPS tracking**
  - Km = 0
  - Déplacement ne devrait pas apparaître
  - Shop Supplies calculé seulement sur main-d'œuvre

- [ ] **Incident sans temps billable**
  - Minutes = 0
  - Main-d'œuvre ne devrait pas apparaître
  - Shop Supplies calculé seulement sur déplacement

- [ ] **Incident avec Fault Determination**
  - Ajustements affichés
  - Crédits appliqués si MAD absorbe
  - Notes visibles

### Polish UI (Priorité 3)
- [ ] **Responsive Mobile**
  - [ ] Colonnes collapsent correctement sur petit écran
  - [ ] Modal plein écran sur mobile
  - [ ] Touch targets suffisants (44x44px minimum)
  - [ ] Inputs clavier mobile optimaux (inputMode="decimal")
  - [ ] Scroll horizontal si nécessaire

- [ ] **Animations**
  - [ ] Transition smooth lors ouverture/fermeture modal
  - [ ] Loading spinners pendant calculs
  - [ ] Success feedback après génération
  - [ ] Error states clairs

- [ ] **UX Improvements**
  - [ ] Tooltips sur icônes
  - [ ] Confirmation avant actions destructives
  - [ ] Keyboard shortcuts (Esc pour fermer, Enter pour soumettre)
  - [ ] Focus management dans le modal

---

## 🔜 Sprint 4 - Placeholders & Testing (Prochain)

### Placeholders Système
- [ ] **Créer 10+ incidents variés**
  - [ ] Mix status (billing_pending, overdue, urgent)
  - [ ] Différents clients
  - [ ] Différents montants
  - [ ] Avec/sans fault determination
  - [ ] Jour et nuit interventions
  - [ ] Variations de temps (30min, 2h, 5h)
  - [ ] Variations de distance (10km, 50km, 150km)

### Debug Buttons
- [ ] **Bouton "Créer Incident Test"**
  - Crée incident completed avec chain billing_pending
  - Données aléatoires mais réalistes
  - Visible seulement en dev mode

- [ ] **Bouton "Marquer Comme Payée"**
  - Change status facture: generated → paid
  - Enlève de la queue
  - Visible seulement en dev mode

- [ ] **Bouton "Reset Queue"**
  - Supprime toutes les factures de test
  - Recrée responsibility chains
  - Visible seulement en dev mode

### Tests End-to-End
- [ ] **Workflow Normal (Happy Path)**
  - Incident créé → assigné → accepté → en route → sur site
  - Diagnostic → Réparation → Finalisation → Retour
  - Completed → billing_pending
  - Génération facture → Envoi au client
  - Paiement reçu → Clôture

- [ ] **Workflow avec Exception**
  - Incident avec dépassement de temps
  - Fault determination (tech fault)
  - Ajustements appliqués
  - Crédit généré
  - Facture ajustée

- [ ] **Workflow Overdue**
  - Incident en retard (>24h)
  - Alertes visibles
  - Escalade si nécessaire
  - Génération malgré retard

---

## 🚀 Sprint 5 - Polish (Futur)

### Animations & Transitions
- [ ] Modal slide-in animation
- [ ] Loading states smooth
- [ ] Skeleton loaders pendant chargement
- [ ] Success/error toasts
- [ ] Micro-interactions (hover, focus, active)

### Keyboard Shortcuts
- [ ] `Esc` - Fermer modal
- [ ] `Enter` - Soumettre/Générer
- [ ] `Tab` - Navigation clavier
- [ ] `Ctrl+K` - Quick search
- [ ] `?` - Afficher shortcuts

### Accessibilité
- [ ] ARIA labels complets
- [ ] Focus visible
- [ ] Screen reader compatible
- [ ] Contrast ratios WCAG AA
- [ ] Keyboard navigation complète

---

## 🔗 Sprint 6 - QuickBooks Integration (Optionnel)

### OAuth Setup
- [ ] QuickBooks OAuth flow
- [ ] Token storage sécurisé
- [ ] Refresh token handling
- [ ] Error handling (expired, revoked)

### Mapping
- [ ] Clients MAD → QuickBooks Customers
- [ ] Items MAD → QuickBooks Items/Services
- [ ] Taxes MAD → QuickBooks Tax Codes
- [ ] Payment terms mapping

### Sync
- [ ] Push factures → QuickBooks Invoices
- [ ] Pull payments ← QuickBooks
- [ ] Conflict resolution
- [ ] Sync status tracking
- [ ] Manual sync button
- [ ] Auto-sync (webhook)

### UI Settings
- [ ] Page configuration QuickBooks
- [ ] Test connexion
- [ ] Mapping interface
- [ ] Sync history/logs
- [ ] Error reporting

---

## 🐛 Bugs Connus

_Aucun bug connu actuellement_

---

## 💡 Idées / Nice-to-Have

### Features
- [ ] **Export CSV/Excel**
  - Queue complète
  - Métriques par période
  - Rapport comptable

- [ ] **Filtres Avancés**
  - Par client
  - Par montant (min/max)
  - Par tech
  - Par branche
  - Par date range

- [ ] **Batch Operations**
  - Générer plusieurs factures d'un coup
  - Envoyer plusieurs emails
  - Marquer plusieurs comme payées

- [ ] **Templates de Facture**
  - PDF personnalisable
  - Logo MAD Services
  - Footer avec infos légales
  - Multi-langues (FR/EN)

### Analytics
- [ ] **Dashboard Métriques**
  - Revenus estimés (pipe line)
  - Revenus réalisés
  - Temps moyen de facturation
  - Taux de paiement (% paid)
  - Top clients par revenus

- [ ] **Graphiques**
  - Évolution revenus mensuels
  - Distribution par type d'intervention
  - Performance par tech
  - Délais de paiement moyens

### Notifications
- [ ] **Alertes Email**
  - Facture overdue
  - Paiement reçu
  - Facture générée
  - Exception/erreur

- [ ] **Alertes SMS** (optionnel)
  - Urgences seulement
  - Overdue critiques

---

## 📋 Checklist Avant Production

### Code Quality
- [ ] Tests unitaires (coverage >80%)
- [ ] Tests E2E (happy paths)
- [ ] Code review complet
- [ ] ESLint warnings = 0
- [ ] TypeScript strict mode
- [ ] Pas de `any` types

### Performance
- [ ] API responses <500ms
- [ ] Modal open <100ms
- [ ] Calculs <50ms
- [ ] Pas de memory leaks
- [ ] Optimized queries (indexes)

### Sécurité
- [ ] Auth check sur tous les endpoints
- [ ] Role-based access (accounting only)
- [ ] Input validation
- [ ] SQL injection prevention (Drizzle handled)
- [ ] XSS prevention
- [ ] CSRF tokens

### Documentation
- [ ] README à jour
- [ ] API documentation
- [ ] User guide (comptable)
- [ ] Admin guide (config)
- [ ] Troubleshooting guide

### Déploiement
- [ ] Environment variables configurées
- [ ] Database migrations testées
- [ ] Backup strategy
- [ ] Rollback plan
- [ ] Monitoring (Sentry, etc.)
- [ ] Logging (errors, events)

---

**Dernière mise à jour**: 2025-11-20  
**Status Sprint 3**: 85% → En test  
**Prochaine action**: Tester modal avec vraies données
