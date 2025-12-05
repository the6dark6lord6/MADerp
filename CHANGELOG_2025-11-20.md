# Changelog - 2025-11-20

## Console Comptable - Debug Session & Critical Fixes

### 🐛 Bugs Fixed

#### 1. Modal Invoice Generator montrait seulement des placeholders
**Impact**: Les comptables ne pouvaient pas générer de vraies factures  
**Cause**: Aucune `responsibility_chain` n'existait pour les incidents complétés  
**Fix**: Script `create-billing-chain.ts` pour créer manuellement les chains manquantes  
**À faire**: Implémenter création automatique dans le workflow de complétion

#### 2. API `/api/accounting/queue` retournait 500 error
**Impact**: Console comptable ne chargeait pas  
**Cause**: Erreur SQL "no such column: createdAt"  
**Cause racine**: Incohérence naming entre DB (snake_case) et schema TypeScript (camelCase)  
**Fix**: Script `fix-all-timestamps.ts` pour ajouter colonnes camelCase et copier les données

#### 3. Drizzle ORM - OrderBy syntax error
**Impact**: Requêtes GPS tracking échouaient  
**Cause**: `.orderBy(column)` au lieu de `.orderBy(asc(column))`  
**Fix**: Ajout import `asc` et correction de la syntaxe dans `billing-calculator.ts`

---

### 📁 Files Modified

#### Code Source
- ✅ `lib/services/billing-calculator.ts`
  - Ajout: `import { asc }` pour orderBy
  - Fix: `.orderBy(asc(gpsTrackingPoint.timestamp))`
  - Commentaires explicatifs ajoutés

- ✅ `app/api/accounting/queue/route.ts`
  - Ajout: Try-catch autour des calculs billables
  - Amélioration: Logging détaillé des erreurs
  - Commentaires explicatifs ajoutés

#### Scripts (Nouveaux)
- ✅ `scripts/create-billing-chain.ts` - Création manuelle responsibility chain
- ✅ `scripts/fix-timestamps.ts` - Fix 3 tables spécifiques
- ✅ `scripts/fix-all-timestamps.ts` - ⭐ Fix automatique toutes les tables
- ✅ `scripts/check-incidents.ts` - Liste incidents dans DB
- ✅ `scripts/check-responsibilities.ts` - Vérifie responsibility chains
- ✅ `scripts/check-schema.ts` - Vérifie schema table user
- ✅ `scripts/check-gps-schema.ts` - Vérifie schema gps_tracking_point
- ✅ `scripts/check-incident-schema.ts` - Vérifie schema incident
- ✅ `scripts/check-responsibility-schema.ts` - Vérifie schema responsibility_chain
- ✅ `scripts/check-fault-schema.ts` - Vérifie schema fault_determination
- ✅ `scripts/check-feed-schema.ts` - Vérifie schema incident_feed_entry

#### Documentation (Nouveaux)
- ✅ `SESSION_2025-11-20_CONSOLE_COMPTABLE_FIX.md` - Session complète détaillée
- ✅ `docs/DRIZZLE_PATTERNS.md` - Guide patterns & gotchas Drizzle ORM
- ✅ `CHANGELOG_2025-11-20.md` - Ce fichier

---

### 🎓 Patterns Discovered

#### 1. Drizzle Integer Timestamps
```typescript
// ❌ INCORRECT
await db.insert(table).values({
  createdAt: Math.floor(Date.now() / 1000)  // TypeError!
});

// ✅ CORRECT
import { sql } from 'drizzle-orm';
const ts = Math.floor(Date.now() / 1000);
await db.insert(table).values({
  createdAt: sql`${ts}`  // Use sql template
});
```

#### 2. Drizzle OrderBy Syntax
```typescript
// ❌ INCORRECT
.orderBy(table.column)

// ✅ CORRECT
import { asc, desc } from 'drizzle-orm';
.orderBy(asc(table.column))
.orderBy(desc(table.column))
```

#### 3. Naming Convention
```typescript
// ✅ RECOMMENDED
export const user = sqliteTable('user', {
  // TypeScript property: camelCase
  // SQL column: snake_case
  createdAt: integer('created_at', { mode: 'timestamp' }),
  emailVerified: integer('email_verified', { mode: 'boolean' }),
});
```

---

### 📊 Database Changes

#### Tables with Timestamp Columns Added
Les colonnes suivantes ont été ajoutées (les anciennes en snake_case sont conservées):

**invoice**
- ✅ `createdAt` (INTEGER) - copie de `created_at`
- ✅ `updatedAt` (INTEGER) - copie de `updated_at`

**billing_snooze_log**
- ✅ `createdAt` (INTEGER) - copie de `created_at`

**quickbooks_mapping**
- ✅ `createdAt` (INTEGER) - copie de `created_at`
- ✅ `updatedAt` (INTEGER) - copie de `updated_at`

**incident_proposal**
- ✅ `createdAt` (INTEGER) - copie de `created_at`

#### New Responsibility Chain
**incident**: `s2tqJ5Hhe295_lE1PB1mH`
- ✅ Chain créée avec stage `billing_pending`
- ✅ Deadline: 24h après création
- ✅ Assignée au role `accounting`

---

### 🧪 Testing Status

#### ✅ Testé et Fonctionnel
- [x] API `/api/accounting/queue` retourne 200 OK
- [x] Incident complété a une responsibility_chain
- [x] Timestamps fonctionnent dans toutes les tables

#### 🔜 À Tester
- [ ] Modal Invoice Generator charge vraies données
- [ ] Calculs de facturation corrects (temps, km, shop supplies)
- [ ] Frais service jour/nuit correct
- [ ] Workflow end-to-end de génération de facture
- [ ] Edge cases (incident sans GPS, sans temps billable)

---

### 🚀 Next Steps

#### Immédiat (Sprint 3 - Finalisation)
1. ✅ Tester modal avec incident réel
2. Vérifier calculs de facturation
3. Tester workflow complet génération facture
4. Polish responsive mobile
5. Bug fixes si découverts

#### Court Terme (Sprint 4)
1. Implémenter auto-création responsibility_chain
   - Hook dans state machine: incident → completed
   - Appeler `transferToAccounting(incidentId)`
2. Ajouter plus d'incidents de test
3. Tester edge cases
4. Debug buttons pour faciliter les tests

#### Moyen Terme (Sprint 5-6)
1. Polish animations et UX
2. QuickBooks integration (optionnel)
3. Métriques et dashboard analytics
4. Cleanup colonnes snake_case (optionnel)

---

### 💡 Recommendations

#### 1. Migration Strategy Going Forward
- Toujours utiliser `drizzle-kit generate` pour migrations
- Réviser migrations générées AVANT push
- Tester sur copie de DB d'abord
- Documenter changements de schema

#### 2. Code Standards
- Integer timestamps: TOUJOURS utiliser `sql\`${ts}\``
- OrderBy: TOUJOURS utiliser `asc()` ou `desc()`
- Colonnes SQL: Préférer snake_case (standard SQL)
- Properties TS: Utiliser camelCase (standard JS/TS)

#### 3. Service Layer
Créer `lib/services/responsibility-transfer.ts`:
```typescript
export async function transferToAccounting(incidentId: string) {
  // Valider incident completed
  // Créer responsibility_chain
  // Calculer deadline
  // Logger événement
}
```

---

### 📚 Documentation References

- **Session détaillée**: `SESSION_2025-11-20_CONSOLE_COMPTABLE_FIX.md`
- **Patterns Drizzle**: `docs/DRIZZLE_PATTERNS.md`
- **Scripts diagnostic**: `scripts/check-*.ts`
- **Scripts fix**: `scripts/fix-*.ts`

---

**Session Duration**: ~2 heures  
**Impact**: Console Comptable maintenant fonctionnelle  
**Status**: ✅ API OK, ⏳ UI à tester  
**Next Action**: Tester modal Invoice Generator avec vraies données
