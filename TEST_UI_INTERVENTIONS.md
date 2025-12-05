# 🧪 Test UI Interventions Tech

## ✅ Ce Qui A Été Implémenté

### Nouveaux Fichiers

1. **`components/tech/InterventionsTabView.tsx`**
   - Composant avec onglets Actives/Archives
   - Auto-refresh toutes les 30s (actives) / 60s (archives)
   - Badge "À la comptabilité" pour archives
   - Couleur grise + opacity pour archives
   - States visuels: loading, empty, error

2. **`app/tech/interventions/page.tsx`**
   - Nouvelle page tech avec tabs
   - Server-side rendering du header
   - Client component pour liste interventions

3. **`app/api/tech/interventions/route.ts`**
   - Endpoint GET avec filtrage
   - Query params: status=active|archived|all
   - Retourne meta (counts)

4. **`lib/hooks/useTechInterventions.ts`**
   - Hook sans SWR (useState + useEffect)
   - Auto-refresh configurable
   - Refresh on focus/visibility change
   - 3 hooks: general + active + archived

### Modifications

5. **`app/tech/page.tsx`**
   - Ajout bouton "📦 Nouvelle Vue" dans header
   - Link vers `/tech/interventions`

---

## 🧪 Comment Tester

### 1. Démarrer le serveur

```bash
# Windows
npm run dev:win

# macOS/Linux
npm run dev
```

Serveur: http://localhost:3000

---

### 2. Se connecter comme Tech

1. Aller à http://localhost:3000/login
2. Utiliser credentials tech

---

### 3. Accéder à la Nouvelle Vue

**Option A**: Depuis dashboard
- Aller à `/tech` (ancienne vue)
- Cliquer sur bouton "📦 Nouvelle Vue (Actives/Archives)"

**Option B**: URL directe
- http://localhost:3000/tech/interventions

---

### 4. Vérifier Onglets

#### Onglet "🔄 Actives"

**Devrait afficher**:
- Interventions avec status: `assigned` ou `in_progress`
- Badge avec count: `Actives (X)`
- Cartes blanches, hover effect
- Progress bar si en pool (diagnostic/repair)

**Si vide**:
- Message: "Aucune intervention active"
- Icône 🔧

#### Onglet "📦 Archives"

**Devrait afficher**:
- Interventions avec status: `completed`
- Badge avec count: `Archives (X)`
- Cartes grises avec opacity 70%
- Badge "💰 À la comptabilité" si transférée
- Message info bleu en haut
- Date de complétion visible

**Si vide**:
- Message: "Aucune intervention archivée"
- Icône 📦

---

### 5. Tester Données

#### Créer Incidents de Test

```bash
npm exec tsx scripts/seed-test-incidents.ts
```

Crée 10 incidents variés dont certains completed.

#### Vérifier DB

```bash
npm exec tsx scripts/check-incidents.ts
```

Montre tous les incidents avec status.

#### Transférer à Billing

Si un incident est completed mais pas transféré:

```bash
npm exec tsx scripts/test-billing-transfer.ts
```

---

### 6. Tester Features

#### Auto-Refresh

- ✅ Laisser la page ouverte 30s
- ✅ Vérifier que données se rafraîchissent
- ✅ Changer d'onglet et revenir
- ✅ Minimiser/restaurer window

#### Navigation

- ✅ Cliquer sur carte → Ouvre `/intervention/[id]`
- ✅ Back browser fonctionne
- ✅ Onglets changent instantanément

#### Responsive

- ✅ Mobile view (375px)
- ✅ Tablet view (768px)
- ✅ Desktop view (1024px+)

#### États

- ✅ Loading state (spinner)
- ✅ Empty state (message + icône)
- ✅ Error state (si API fail)
- ✅ Data state (cartes)

---

## 🎨 Design Specs

### Actives
```
Background: white (#FFFFFF)
Border: slate-200
Hover: border-blue-300 + shadow-md
Progress bar: blue-500 (< 50%), yellow-500 (50-90%), orange-500 (> 90%)
```

### Archives
```
Background: slate-50 (#F8FAFC)
Border: slate-200
Opacity: 70%
Hover: opacity-100
Badge comptabilité: blue-100 bg, blue-700 text
```

### Tabs
```
Active tab: blue-600 bg, white text, shadow-sm
Inactive tab: slate-600 text, hover slate-900
Badge count: 
  - Active tab: blue-500 bg, white text
  - Inactive tab: slate-200 bg, slate-600 text
```

---

## 🐛 Troubleshooting

### Erreur "No tech interventions found"

**Cause**: Aucun incident assigné au tech connecté

**Solution**:
```bash
# Créer des incidents de test
npm exec tsx scripts/seed-test-incidents.ts
```

### Erreur "Forbidden - Tech only"

**Cause**: Utilisateur n'est pas tech

**Solution**: Se connecter avec user role='tech'

### Tabs ne s'affichent pas

**Cause**: Hook ne fetch pas données

**Solutions**:
1. Vérifier serveur lancé
2. Vérifier console browser pour erreurs
3. Vérifier API: http://localhost:3000/api/tech/interventions?status=active

### Archives vides mais incidents completed existent

**Cause**: Incidents pas transférés à billing

**Solution**:
```bash
npm exec tsx scripts/test-billing-transfer.ts
```

---

## ✅ Checklist Test

### Features Basiques
- [ ] Onglet Actives charge
- [ ] Onglet Archives charge
- [ ] Counts corrects dans badges
- [ ] Switch entre onglets fonctionne
- [ ] Cartes cliquables → navigation

### Styling
- [ ] Archives grises + opacity
- [ ] Badge "À la comptabilité" visible
- [ ] Progress bar (si applicable)
- [ ] Hover effects fonctionnent
- [ ] Responsive mobile/tablet/desktop

### Data
- [ ] Actives = assigned + in_progress
- [ ] Archives = completed
- [ ] States parsed correctement
- [ ] Dates formatées FR-CA
- [ ] Transfert billing détecté

### Auto-Refresh
- [ ] Refresh toutes les 30s (actives)
- [ ] Refresh toutes les 60s (archives)
- [ ] Refresh on focus
- [ ] Refresh on visibility change
- [ ] Refresh manuel fonctionne

### Edge Cases
- [ ] 0 actives → message empty
- [ ] 0 archives → message empty
- [ ] API error → message erreur
- [ ] Loading state visible
- [ ] Network offline → gère gracefully

---

## 📊 URLs de Test

| Page | URL |
|------|-----|
| Ancienne vue tech | http://localhost:3000/tech |
| Nouvelle vue tabs | http://localhost:3000/tech/interventions |
| API actives | http://localhost:3000/api/tech/interventions?status=active |
| API archives | http://localhost:3000/api/tech/interventions?status=archived |
| Dashboard principal | http://localhost:3000/dashboard |

---

## 🚀 Next Steps (Si Tests Passent)

1. **Remplacer ancienne vue** (optionnel)
   - Modifier `/tech/page.tsx` pour utiliser tabs
   - Ou garder les 2 vues (ancienne + nouvelle)

2. **Améliorer UX**
   - Notifications push quand intervention complétée
   - Badge "NEW" sur Archives si < 24h
   - Filtres additionnels (date, client, etc.)

3. **Analytics**
   - Track temps moyen par intervention
   - Track nombre interventions/jour
   - Dashboard stats tech

4. **Mobile App**
   - PWA pour accès rapide
   - Notifications push natives
   - Mode offline avec sync

---

## 📝 Notes

- **Auto-refresh**: Peut être désactivé en passant `refreshInterval: 0` au hook
- **Performance**: Hook utilise memo pour éviter re-renders inutiles
- **Caching**: Pas de cache (chaque refresh = nouveau fetch)
- **Erreurs**: Affichées dans console browser + state `isError`

---

**Date création**: 2025-11-20  
**Auteur**: Memex AI  
**Status**: ✅ Prêt à tester
