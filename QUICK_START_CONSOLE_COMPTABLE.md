# 🚀 Quick Start - Console Comptable

**Created**: 2025-11-19
**Status**: Sprint 3 UI Complete (55%)
**Dev Server**: ✅ Running on http://localhost:3000

---

## ⚡ Test en 2 Minutes

### 1. Le serveur tourne déjà! ✅
```
Dev server: http://localhost:3000
Network: http://192.168.0.64:3000
```

### 2. Activer Dev Mode (30 sec)
```
1. Ouvrir http://localhost:3000
2. Login: superadmin
3. Menu (☰) → "Super Admin"
4. Toggle "Dev Mode" → ON
5. Badge purple "🛠️ DEV MODE" apparaît
```

### 3. Voir la Console (10 sec)
```
Menu (☰) → "Comptabilité"
OU
Direct: http://localhost:3000/accounting
```

### 4. Explore! (1 min)
- ✅ **10 interventions test** avec badge 🧪 TEST
- ✅ **Header**: 4 stats (Total: 10, Overdue: 2, Urgent: 3, Revenus: ~$9k)
- ✅ **Sidebars**: Click icons gauche/droite pour toggle
- ✅ **Cards**: Click pour expand/collapse
- ✅ **Tri**: Dropdown "Par Urgence / Montant / Date"
- ✅ **Filtres**: "Tout / En Retard / Urgent / Snoozed"

---

## 🎨 Ce Que Tu Vois

### Header Stats
```
┌─────────────┬─────────────┬─────────────┬─────────────┐
│ Total: 10   │ Overdue: 2  │ Urgent: 3   │ $9,027.00   │
│ (blue)      │ (red)       │ (orange)    │ (green)     │
└─────────────┴─────────────┴─────────────┴─────────────┘
```

### 3 Colonnes Layout
```
┌─────────┬────────────────────────────┬─────────┐
│ Metrics │         Queue              │ Détails │
│ (250px) │       (flexible)           │ (350px) │
│         │                            │         │
│ KPIs    │ 🧪 Transport Bolduc        │ Client  │
│ Stats   │ 🧪 Excavation Lapointe     │ Info    │
│ Actions │ 🧪 Construction Roy        │ Temps   │
│         │ 🧪 Foresterie Dubois       │ KM      │
│ Toggle◀ │ 🧪 Transport Intermodal    │ Toggle▶ │
│         │ ...                        │         │
└─────────┴────────────────────────────┴─────────┘
```

### Card States
```
COLLAPSED (default):
┌────────────────────────────────────────┐
│ 🧪 Transport Bolduc Inc.     ⏱️ -8h    │
│ Système hydraulique défaillant         │
│ Marc Tremblay              $1,275.00   │
│ [Faute: Client] [Prête]                │
└────────────────────────────────────────┘

EXPANDED (click):
┌────────────────────────────────────────┐
│ ... (same as above) ...                │
├────────────────────────────────────────┤
│ Temps: 3h 0min    KM: 85 km            │
│ Complétée: Nov 19  Deadline: Nov 18    │
│ [Générer Facture]                      │
└────────────────────────────────────────┘
```

---

## 🎯 Ce Qui Marche

- ✅ **Layout responsive** - 3 colonnes collapsible
- ✅ **10 placeholders** - Données test réalistes
- ✅ **Tri** - Par urgence/montant/date
- ✅ **Filtres** - All/Overdue/Urgent/Snoozed
- ✅ **Cards expand** - Click pour voir détails
- ✅ **Sidebars toggle** - Gauche (metrics) + Droite (détails)
- ✅ **Auto-expand** - Sidebar droite s'ouvre sur sélection
- ✅ **Dev mode** - Mix placeholders + real data
- ✅ **Timer badges** - Couleurs selon urgence
- ✅ **Badge 🧪** - Visible sur placeholders

---

## ⏳ Ce Qui Reste (Sprint 3)

- ⏳ **Modals** (4h)
  - InvoiceGeneratorModal - Éditer + preview facture
  - BillingSnoozeModal - Snooze avec raisons
  
- ⏳ **Actions** (2h)
  - Connect "Générer Facture" → API
  - Connect "Snooze" → API
  - Refresh data après action
  
- ⏳ **Polish** (2h)
  - Mobile responsive
  - Loading states
  - Error handling

**Total restant**: ~6-8h (1 jour ouvrable)

---

## 🐛 Known Issues

### Build TypeScript Cache ⚠️
- **Impact**: Build prod fail (type check)
- **Workaround**: Dev server marche parfaitement ✅
- **Fix**: Restart machine OU clear caches
- **Priority**: Medium (non-bloquant pour dev)

### Boutons Placeholder
- **Impact**: "Générer Facture" / "Snooze" pas connectés
- **Workaround**: Attendre Sprint 3 suite
- **Priority**: High
- **ETA**: Prochaine session

---

## 📚 Documentation

### Guides
- `docs/TESTING_CONSOLE_COMPTABLE.md` - Guide test complet (12 tests)
- `docs/SESSION_2025-11-19_SPRINT3_UI.md` - Session summary détaillé
- `docs/BILLING_SYSTEM_SPEC.md` - Spec système complet

### Project Rules
- Section "Console Comptable" dans `project_rules`
- Timer 24h ouvrables
- Snooze support-oriented
- QuickBooks integration

### Code
- `lib/data/billing-placeholders.ts` - 10 interventions test
- `components/accounting/*` - 8 composants UI
- `lib/hooks/use*Billing*.ts` - 3 hooks prêts
- `app/api/accounting/*` - 6 endpoints API

---

## 🎨 Screenshots Suggérés

Pour documenter ton travail:
1. Header avec stats
2. Layout 3 colonnes (collapsed/expanded)
3. Queue avec placeholders + badge 🧪
4. Card expanded avec détails
5. Sidebar metrics (gauche)
6. Sidebar détails (droite)
7. Tri par montant
8. Filtre "En Retard"
9. Dev mode badge
10. Responsive (si temps)

---

## 💡 Tips

### Navigation Rapide
```
Ctrl+Click sur card → Ouvre dans new tab
Shift+Click sur sidebar → Quick toggle
Scroll dans queue → Sticky header
```

### Dev Mode Toggle
```
Badge purple (bottom-right) → Click pour ON/OFF
Toggle OFF → Placeholders disparaissent
Toggle ON → Placeholders réapparaissent
```

### Keyboard Shortcuts
```
Escape → Ferme modals (quand implémentés)
Tab → Navigation form fields
Enter → Submit forms
```

---

## 🚀 Prochaines Étapes

### Session Suivante (6-8h)

**Morning** (4h):
1. Fix build cache (30 min)
2. Create InvoiceGeneratorModal (2h30)
3. Create BillingSnoozeModal (1h)

**Afternoon** (4h):
4. Connect actions to APIs (2h)
5. Polish & responsive (1h)
6. E2E testing (1h)

**Result**: Sprint 3 complete! 🎉

---

## ❓ Questions Fréquentes

**Q: Pourquoi build prod fail mais dev marche?**
A: TypeScript cache issue avec integer timestamps. Dev server plus permissif.

**Q: Comment avoir de vraies données?**
A: Créer interventions via interface Tech → Compléter → Apparaissent en billing_pending

**Q: Placeholders persistent en prod?**
A: Non, conditionnés sur Dev Mode (OFF par défaut en prod)

**Q: Comment tester snooze/génération?**
A: Attendre modals (Sprint 3 suite) ou test via API directement

**Q: Mobile responsive?**
A: Basique OK, optimisation complète en Sprint 3 polish

---

## 🎯 Success Checklist

Après 2 min de test, tu devrais avoir:
- [x] Dev server running
- [x] Dev mode activé
- [x] Console comptable visible
- [x] 10 placeholders avec 🧪
- [x] Header stats à jour
- [x] Sidebars toggle
- [x] Cards expand/collapse
- [x] Tri/filtrage marche
- [x] Couleurs urgence visibles
- [x] Layout professionnel

**Si tout checké**: ✅ Sprint 3 UI SUCCESS!

---

## 📞 Need Help?

**Build issues**: 
- Clear `.next` folder
- Restart dev server
- Check console errors

**UI issues**:
- Check browser console (F12)
- Verify Dev Mode ON
- Check network tab

**Data issues**:
- Verify placeholders imported
- Check dev mode conditional
- Inspect hook return values

---

**Enjoy testing! 🚀**

*Console Comptable - Professional billing interface for MAD Services*
