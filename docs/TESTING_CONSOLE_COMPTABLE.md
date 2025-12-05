# 🧪 Guide de Test - Console Comptable

**Date**: 2025-11-19
**Sprint**: 3 - UI Components
**Statut**: Dev server actif, UI complète, APIs prêtes

---

## ✅ Pré-requis

1. **Dev server running**: `npm run dev:win` (port 3000)
2. **Dev Mode activé**: Via menu Super Admin
3. **User superadmin**: Accès complet à la console

---

## 🎯 Objectifs du Test

Vérifier que la console comptable affiche correctement:
- ✅ Layout 3 colonnes responsive
- ✅ 10 interventions test (placeholders)
- ✅ Mix avec données réelles (si existantes)
- ✅ Tri/filtrage fonctionnel
- ✅ Cards expand/collapse
- ✅ Sidebars toggle
- ✅ Timer badges avec couleurs urgence
- ✅ Badge 🧪 TEST sur placeholders

---

## 📋 Procédure de Test

### 1. Activer Dev Mode (1 min)

```
1. Ouvrir http://localhost:3000
2. Login superadmin
3. Menu hamburger → "Super Admin"
4. Section "Mode Développement"
5. Toggle "Dev Mode" → ON
6. Badge "🛠️ DEV MODE" apparaît (purple, bottom-right)
```

**Résultat attendu**: Badge purple visible, pulse animation

---

### 2. Accéder Console Comptable (1 min)

```
1. Menu hamburger → "Comptabilité"
   OU
2. Direct: http://localhost:3000/accounting
```

**Résultat attendu**: Page se charge, header visible

---

### 3. Vérifier Header Stats (1 min)

**4 cards attendues**:

| Card | Valeur Attendue | Couleur |
|------|----------------|---------|
| Total en Attente | 10 | Bleu |
| En Retard | 2 | Rouge |
| Urgent | 3 | Orange |
| Revenus Estimés | ~$9,000 | Vert |

**Actions**:
- Vérifier que les chiffres correspondent
- Hover sur cards → Devrait être interactif

**Screenshot**: `test-1-header-stats.png`

---

### 4. Vérifier Layout 3 Colonnes (2 min)

**État initial**:
- Sidebar gauche: FERMÉE (48px, icon vertical)
- Queue centre: 100% width
- Sidebar droite: FERMÉE (48px, icon vertical)

**Test toggle gauche**:
1. Click icon "Métriques" (gauche)
2. Sidebar expand → 250px
3. Queue réduit → ~70% width
4. Click "<" pour re-collapse

**Test toggle droite**:
1. Click icon "Détails" (droite)
2. Sidebar expand → 350px
3. Message: "Sélectionnez une intervention..."

**Test both open**:
1. Ouvrir les deux sidebars
2. Queue au milieu → ~40% width
3. Vérifier pas d'overflow, tout visible

**Screenshots**: 
- `test-2-layout-collapsed.png`
- `test-2-layout-expanded.png`

---

### 5. Vérifier Queue List (3 min)

**10 interventions attendues**:

| ID | Client | Montant | Statut | Badge TEST |
|----|--------|---------|--------|------------|
| placeholder-001 | Transport Bolduc | $1,275 | Critical (rouge) | ✅ |
| placeholder-002 | Excavation Lapointe | $689 | Urgent (orange) | ✅ |
| placeholder-003 | Construction Roy | $245 | Snoozed (bleu) | ✅ |
| placeholder-004 | Foresterie Dubois | $450 | Normal (vert) | ✅ |
| placeholder-005 | Transport Intermodal | $1,950 | Critical (rouge) | ✅ |
| placeholder-006 | Carrière St-Laurent | $987 | Urgent (orange) | ✅ |
| placeholder-007 | Déneigement Côté | $325 | Normal (vert) | ✅ |
| placeholder-008 | Groupe Minier Noranda | $1,875 | Snoozed (bleu) | ✅ |
| placeholder-009 | Transport Express 440 | $410 | Normal (vert) | ✅ |
| placeholder-010 | Cimenterie Lafarge | $568 | Urgent (orange) | ✅ |

**Vérifications**:
- ✅ Chaque card a badge "🧪 TEST" (top-right, purple)
- ✅ Timer badge avec temps restant/dépassé
- ✅ Couleurs selon urgence (rouge/orange/vert/bleu)
- ✅ Company name + problem visible
- ✅ Tech name + montant visible
- ✅ Badges supplémentaires (Snoozed, Faute, Prête)

**Screenshot**: `test-3-queue-list.png`

---

### 6. Test Tri (2 min)

**Dropdown "Par Urgence"** (défaut):
```
Ordre attendu:
1. placeholder-001 (Critical, overdue -8h)
2. placeholder-005 (Critical, overdue -1h40)
3. placeholder-002 (Urgent, reste 1h30)
4. placeholder-006 (Urgent, reste 1h15)
5. placeholder-010 (Urgent, reste 1h50)
6. placeholder-003 (Normal snoozed, reste 8h)
7. placeholder-004 (Normal, reste 20h)
8. placeholder-007 (Normal, reste 30h)
9. placeholder-008 (Normal snoozed, reste 4h)
10. placeholder-009 (Normal, reste 25h)
```

**Test "Par Montant"**:
1. Click dropdown → "Par Montant"
2. Ordre attendu: $1,950 → $1,875 → $1,275 → ... → $245

**Test "Par Date"**:
1. Click dropdown → "Par Date"
2. Ordre attendu: Plus vieux en premier (FIFO)

**Screenshot**: `test-4-sorting.png`

---

### 7. Test Filtrage (2 min)

**Dropdown "Tout (10)"**:

**Test "En Retard"**:
1. Click dropdown → "En Retard (2)"
2. Visible: placeholder-001, placeholder-005
3. Count: "2 interventions affichées"

**Test "Urgent"**:
1. Click dropdown → "Urgent (3)"
2. Visible: placeholder-002, placeholder-006, placeholder-010
3. Count: "3 interventions affichées (filtrées sur 10)"

**Test "Snoozed"**:
1. Click dropdown → "Snoozed (3)"
2. Visible: placeholder-003, placeholder-008, placeholder-010
3. Raison snooze visible dans card

**Screenshot**: `test-5-filtering.png`

---

### 8. Test Card Expand (2 min)

**Card collapsed** (état initial):
- 3 rows: Company/Timer, Tech/Montant, Badges
- Height: ~150px

**Click sur placeholder-001**:
1. Card expand → ~300px height
2. Section "Détails" apparaît
3. Grid 2x2:
   - Temps Billable: 3h 0min
   - KM Billables: 85 km
   - Complétée: [date]
   - Deadline: [date rouge si overdue]
4. Boutons actions:
   - "Générer Facture" (vert)
   - Pas de "Réviser Snooze" (pas snoozed)

**Click sur placeholder-003** (snoozed):
1. Card expand
2. Bouton "Réviser Snooze" visible
3. Raison snooze affichée

**Re-click sur même card**:
1. Card collapse → retour à 150px

**Screenshot**: 
- `test-6-card-expanded.png`
- `test-6-card-collapsed.png`

---

### 9. Test Sidebar Droite Auto-Expand (2 min)

**État initial**: Sidebar droite fermée

**Click sur placeholder-002**:
1. Sidebar droite **auto-open** → 350px
2. Détails affichés:
   - Client: Excavation Lapointe
   - Problem: Fuite hydraulique majeure
   - Tech: Sophie Gagnon
3. Section "Temps Billable": Breakdown assessment/diagnostic/repair/finalization
4. Section "Distance": Aller/Retour/Total
5. Montant Estimé: $689.00 (vert)

**Placeholder vs Real**:
- Si placeholder: Message "Données de Test" + "Détails complets disponibles pour interventions réelles"
- Si réelle: Données complètes

**Screenshot**: `test-7-sidebar-details.png`

---

### 10. Test Sidebar Gauche Metrics (2 min)

**Ouvrir sidebar gauche**:

**Section "Vue d'Ensemble"**:
- Revenus Potentiels: ~$9,000 (vert)
- Temps Moy. Restant: ~12h (calcul dynamique)

**Section "Par Statut"**:
- En Retard: 2 (rouge)
- Urgent: 3 (orange)
- Snoozed: 3 (bleu)
- Normal: 2 (vert)

**Section "Détails"**:
- Avec Faute: 6
- Prêtes à Générer: 8
- Bloquées: 2

**Actions Rapides** (placeholders):
- Bouton "Générer Tout"
- Bouton "Export CSV"

**Screenshot**: `test-8-sidebar-metrics.png`

---

### 11. Test Responsive (3 min)

**Resize fenêtre → Tablet (768px)**:
- Layout reste 3 colonnes
- Queue width ajusté
- Cards restent lisibles

**Resize → Mobile (375px)**:
- Layout devrait adapter (si implémenté)
- Sidebars peut-être overlay

**Note**: Responsive mobile pas encore optimisé dans Sprint 3

**Screenshot**: `test-9-responsive.png`

---

### 12. Test Dev Mode Badge (1 min)

**Bottom-right de la page**:
- Badge: "🧪 Dev Mode: 10 placeholders + 0 réelles"
- Couleur: Purple
- Click → Toggle dev mode ON/OFF

**Toggle OFF**:
- Placeholders disparaissent
- Seulement interventions réelles visibles
- Si 0 réelles: "Aucune intervention en attente"

**Toggle ON**:
- Placeholders réapparaissent

**Screenshot**: `test-10-dev-badge.png`

---

## ❌ Erreurs Connues / À Ignorer

**Build prod fail**:
- TypeScript cache issue avec integer timestamps
- **Impact**: AUCUN sur dev server
- **Workaround**: Utiliser dev server pour tests
- **Fix**: À venir (restart machine / clear TSC cache)

**APIs non connectées**:
- Boutons "Générer Facture" / "Réviser Snooze" → Placeholders
- **Sprint 4**: Connection aux APIs réelles

**Modals manquants**:
- InvoiceGeneratorModal → À créer
- BillingSnoozeModal → À créer
- **Sprint 3 suite**: Création modals

---

## 📊 Checklist Validation

### Layout & Structure
- [ ] Header 4 stats cards affichées
- [ ] Layout 3 colonnes présent
- [ ] Sidebar gauche toggle fonctionne
- [ ] Sidebar droite toggle fonctionne
- [ ] Queue centre ajuste width

### Queue List
- [ ] 10 placeholders affichés
- [ ] Badge 🧪 TEST sur chaque placeholder
- [ ] Couleurs urgence correctes (rouge/orange/vert/bleu)
- [ ] Timer badges affichés
- [ ] Badges supplémentaires (Snoozed/Faute/Prête)

### Tri & Filtrage
- [ ] Tri par urgence fonctionne
- [ ] Tri par montant fonctionne
- [ ] Tri par date fonctionne
- [ ] Filtre "En Retard" fonctionne
- [ ] Filtre "Urgent" fonctionne
- [ ] Filtre "Snoozed" fonctionne
- [ ] Count affiche bon nombre

### Interactions
- [ ] Card expand au click
- [ ] Card collapse au re-click
- [ ] Sidebar droite auto-open sur sélection
- [ ] Détails affichés dans sidebar droite
- [ ] Metrics affichées dans sidebar gauche

### Dev Mode
- [ ] Badge "🛠️ DEV MODE" visible quand actif
- [ ] Badge indicator "10 placeholders + X réelles"
- [ ] Toggle ON/OFF fonctionne
- [ ] Placeholders disparaissent quand OFF

---

## 🐛 Bugs à Reporter

Si vous trouvez des bugs durant les tests, documenter:

```markdown
### Bug #X: [Titre court]

**Environnement**: Dev server / localhost:3000
**Page**: /accounting
**User**: superadmin
**Dev Mode**: ON/OFF

**Étapes pour reproduire**:
1. 
2. 
3. 

**Résultat attendu**:


**Résultat observé**:


**Screenshot**: bug-X.png

**Console errors**: 
```

---

## ✅ Résultat Attendu Final

Après tous les tests, vous devriez avoir:
- ✅ Console comptable visuellement complète
- ✅ 10 interventions test visibles (dev mode)
- ✅ Tri/filtrage fonctionnel
- ✅ Cards expand/collapse
- ✅ Sidebars toggle + auto-expand
- ✅ Metrics à jour
- ✅ UI professionnelle et claire
- ⏳ Actions à connecter (Sprint 4)
- ⏳ Modals à créer (Sprint 3 suite)

**Progression Sprint 3**: ~55% UI, 0% Actions, 0% Modals

---

## 📞 Support

**Questions / Bugs**: Documenter dans ce fichier ou créer issue

**Prochaine session**: 
- Fix build TypeScript cache
- Créer modals (Invoice Generator + Snooze)
- Connecter actions aux APIs
- Polish responsive mobile

---

**Bon test! 🚀**
