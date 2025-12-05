# 🚀 START HERE - MAD Services CRM

**Dernière mise à jour**: 2025-11-20  
**Phase actuelle**: Sprint 3 Console Comptable (85% → Testing)

---

## 📍 Où en sommes-nous?

```
✅ Phase 1: Authentication & Dashboard
✅ Phase 2: Tech Mobile App (Hot Potato Workflow)
✅ Phase 3: Dispatcher Console
🔄 Phase 4: Console Comptable (85% - En test)
   ├─ ✅ Backend API complet
   ├─ ✅ UI 10 composants
   ├─ ✅ 2 Modals (Invoice + Snooze)
   ├─ ✅ Auto-génération lignes
   ├─ ✅ Shop Supplies 3% dynamique
   ├─ ✅ Bugs critiques fixés (2025-11-20)
   └─ ⏳ Tests UI/UX en cours
```

---

## 🎯 Action Immédiate

### Tester la Console Comptable

1. **Démarrer le serveur** (si pas déjà fait)
   ```bash
   npm run dev:win
   ```

2. **Ouvrir la console**
   ```
   http://localhost:3000/accounting
   ```

3. **Tester le modal Invoice Generator**
   - Cliquer "Générer Facture" sur l'incident affiché
   - Vérifier que les vraies données chargent (pas placeholder)
   - Valider les 4 lignes auto-générées
   - Tester le workflow complet

4. **Voir TODO détaillé**
   ```
   TODO_CONSOLE_COMPTABLE.md
   ```

---

## 📚 Documentation Session 2025-11-20

### Bugs Fixés Aujourd'hui
```
1. Modal affichait seulement placeholders
   └─> Fix: Création responsibility_chain manquante
   
2. API /api/accounting/queue erreur 500
   └─> Fix: Timestamps snake_case vs camelCase
   
3. OrderBy syntax error
   └─> Fix: Import asc/desc Drizzle
```

### Documents Clés (LIRE D'ABORD)
```
📄 SUMMARY_2025-11-20.md              ← Résumé visuel QUICK
📄 SESSION_2025-11-20_...FIX.md       ← Investigation détaillée
📄 docs/DRIZZLE_PATTERNS.md           ← Patterns Drizzle ORM
📄 TODO_CONSOLE_COMPTABLE.md          ← Prochaines étapes
📄 CHANGELOG_2025-11-20.md            ← Changements code
```

### Scripts Utiles Créés
```bash
# Diagnostic
npm exec tsx scripts/check-incidents.ts
npm exec tsx scripts/check-responsibilities.ts
npm exec tsx scripts/check-schema.ts

# Fix (déjà exécutés)
npm exec tsx scripts/create-billing-chain.ts     # ✅ Done
npm exec tsx scripts/fix-all-timestamps.ts       # ✅ Done
```

---

## 🏗️ Architecture Console Comptable

### Workflow
```
1. Incident complété par tech
   └─> responsibility_chain créée (stage: billing_pending)
   
2. Console comptable affiche dans la queue
   └─> Sorted par urgence (overdue, deadline proche)
   
3. Comptable clique "Générer Facture"
   └─> Modal s'ouvre avec 4 lignes auto-générées:
       - Main-d'œuvre @ $135/h
       - Déplacement @ $1.50/km
       - Shop Supplies 3% (calculé dynamiquement)
       - Frais Service $100 jour / $175 nuit
   
4. Révision rapide (5-10 secondes cas normal)
   └─> Éditer si nécessaire (10% des cas)
   
5. Cliquer "Générer Facture"
   └─> Facture créée, envoyée au client
   └─> Incident sort de la queue comptable
```

### Composants Principaux
```
app/accounting/page.tsx
├─ BillingQueueSidebar        (Liste interventions)
├─ BillingQueueCard           (Card + actions)
├─ InterventionDetailPanel    (Détails + médias)
├─ BillingMetricsHeader        (Métriques globales)
├─ InvoiceGeneratorModal       (⭐ Modal facturation)
└─ BillingSnoozeModal          (Snooze deadline)
```

### API Endpoints
```
GET  /api/accounting/queue              ← Liste billing_pending
GET  /api/accounting/invoice/preview    ← Auto-génère lignes
POST /api/accounting/invoice/generate   ← Crée facture
POST /api/accounting/invoice/send       ← Envoie au client
PATCH /api/accounting/snooze            ← Reporte deadline
GET  /api/accounting/metrics            ← Stats dashboard
```

---

## 🎓 Patterns Critiques (Drizzle ORM)

### 1. Integer Timestamps
```typescript
// ❌ NE PAS FAIRE
await db.insert(table).values({
  createdAt: Math.floor(Date.now() / 1000)  // TypeError!
});

// ✅ CORRECT
import { sql } from 'drizzle-orm';
const ts = Math.floor(Date.now() / 1000);
await db.insert(table).values({
  createdAt: sql`${ts}`
});
```

### 2. OrderBy Syntax
```typescript
// ❌ NE PAS FAIRE
.orderBy(table.column)

// ✅ CORRECT
import { asc, desc } from 'drizzle-orm';
.orderBy(asc(table.column))
```

### 3. Naming Convention
```typescript
// ✅ RECOMMANDÉ
export const table = sqliteTable('table_name', {
  // TypeScript: camelCase (code)
  // SQL: snake_case (DB column)
  createdAt: integer('created_at', { mode: 'timestamp' }),
});
```

**Voir documentation complète**: `docs/DRIZZLE_PATTERNS.md`

---

## 🧪 Testing Checklist

### Priorité 1 - Must Do
- [ ] Console comptable affiche l'incident réel
- [ ] Modal charge les vraies données
- [ ] Les 4 lignes sont correctes
- [ ] Shop Supplies 3% recalcule dynamiquement
- [ ] Génération de facture fonctionne

### Priorité 2 - Should Do
- [ ] Éditer ligne (quantité, prix)
- [ ] Décocher ligne (exclusion)
- [ ] Ajouter ligne personnalisée
- [ ] Ajuster rabais
- [ ] Changer termes paiement
- [ ] Workflow end-to-end

### Priorité 3 - Nice to Have
- [ ] Edge case: incident sans GPS
- [ ] Edge case: incident sans temps
- [ ] Edge case: fault determination
- [ ] Responsive mobile
- [ ] Animations smooth

---

## 🚀 Prochains Sprints

### Sprint 3 - Finalisation (En cours)
```
85% → 100%
- Tests UI/UX
- Bug fixes
- Polish responsive
```

### Sprint 4 - Placeholders & Testing
```
- 10+ incidents de test variés
- Debug buttons (dev mode)
- Tests E2E automatisés
```

### Sprint 5 - Polish
```
- Animations & transitions
- Keyboard shortcuts
- Accessibilité
- UX improvements
```

### Sprint 6 - QuickBooks (Optionnel)
```
- OAuth setup
- Mapping (clients, items, taxes)
- Sync bidirectionnel
- UI settings
```

---

## 📖 Guides de Référence

### Pour Développeurs
```
docs/DRIZZLE_PATTERNS.md              ← Patterns ORM
ARCHITECTURE_OVERVIEW.md              ← Architecture globale
DATABASE_COMPLETE.md                  ← Schema DB complet
```

### Pour Testing
```
TODO_CONSOLE_COMPTABLE.md             ← Checklist tests
TESTING_GUIDE.md                      ← Guide tests généraux
COMMENT_TESTER.md                     ← Guide tests FR
```

### Pour Debugging
```
SESSION_2025-11-20_...FIX.md          ← Session debug récente
scripts/check-*.ts                    ← Scripts diagnostic
```

---

## 🆘 Troubleshooting

### Problème: API retourne 500
```bash
# Vérifier logs serveur
# Check erreur SQL dans terminal

# Scripts diagnostic:
npm exec tsx scripts/check-incidents.ts
npm exec tsx scripts/check-responsibilities.ts
```

### Problème: Modal ne charge pas données
```bash
# Vérifier que responsibility_chain existe
npm exec tsx scripts/check-responsibilities.ts

# Si manquante, créer:
npm exec tsx scripts/create-billing-chain.ts
```

### Problème: Colonnes SQL inexistantes
```bash
# Fix timestamps (déjà fait normalement):
npm exec tsx scripts/fix-all-timestamps.ts
```

---

## 🔗 Liens Rapides

| Page | URL |
|------|-----|
| Console Comptable | http://localhost:3000/accounting |
| Tech Dashboard | http://localhost:3000/tech |
| Dispatcher Console | http://localhost:3000/dispatcher |
| Admin Panel | http://localhost:3000/admin |
| Login | http://localhost:3000/auth/login |

---

## 📞 Support

### Documentation
- Voir `SUMMARY_2025-11-20.md` pour résumé rapide
- Voir `SESSION_2025-11-20_CONSOLE_COMPTABLE_FIX.md` pour détails complets
- Voir `docs/DRIZZLE_PATTERNS.md` pour patterns techniques

### Scripts
- Tous les scripts dans `scripts/`
- Scripts check-* pour diagnostic
- Scripts fix-* pour corrections

### Logs
- Terminal serveur pour erreurs backend
- Browser console pour erreurs frontend
- Network tab pour requêtes API

---

## ✅ Quick Start

```bash
# 1. Démarrer serveur
npm run dev:win

# 2. Ouvrir console comptable
# http://localhost:3000/accounting

# 3. Tester modal Invoice Generator

# 4. Voir TODO pour prochaines étapes
# TODO_CONSOLE_COMPTABLE.md
```

---

**🎯 Tu es prêt!** Commence par tester le modal avec l'incident réel.

**Questions?** Consulte `SUMMARY_2025-11-20.md` pour un aperçu rapide.
