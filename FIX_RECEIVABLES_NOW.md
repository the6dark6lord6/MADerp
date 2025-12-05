# 🚨 FIX CRITIQUE - Role 'receivables'

## Problème

L'API `/api/accounting/invoice/finalize` essaie d'utiliser:
```typescript
currentHolderRole: 'receivables'
```

Mais `'receivables'` **N'EXISTE PAS** dans l'enum du schema.

**Résultat**: Erreur SQLite à chaque fois qu'on essaie de finaliser une facture.

---

## ✅ Solution Recommandée (5 min)

### Utiliser 'accounting' au lieu de 'receivables'

Plus simple, cohérent, pas de migration requise.

### Étape 1: Éditer API Finalize

**Fichier**: `app/api/accounting/invoice/finalize/route.ts`

**Ligne 160**, changer:

```typescript
// ❌ AVANT
await db
  .update(responsibilityChain)
  .set({
    stage: 'client_payment_pending',
    currentHolderRole: 'receivables', // ← ERREUR
    handoffAt: sql`${now}`,
    updatedAt: sql`${now}`,
    overdueAt: sql`${now + (termsNet * 24 * 60 * 60)}`,
    expectedHandoffMinutes: termsNet * 24 * 60,
  })
  .where(eq(responsibilityChain.incidentId, incidentId));
```

```typescript
// ✅ APRÈS
await db
  .update(responsibilityChain)
  .set({
    stage: 'client_payment_pending',
    currentHolderRole: 'accounting', // ← FIX: utiliser 'accounting'
    handoffAt: sql`${now}`,
    updatedAt: sql`${now}`,
    overdueAt: sql`${now + (termsNet * 24 * 60 * 60)}`,
    expectedHandoffMinutes: termsNet * 24 * 60,
  })
  .where(eq(responsibilityChain.incidentId, incidentId));
```

### Étape 2: Mettre à jour Console Logs

**Même fichier**, ligne 169, changer:

```typescript
// ❌ AVANT
console.log('   ✅ Responsibility transferred to receivables');

// ✅ APRÈS
console.log('   ✅ Responsibility transferred to accounting (receivables stage)');
```

### Étape 3: Tester

```bash
# 1. Créer un incident de test
npm exec tsx scripts/seed-test-incidents.ts

# 2. Démarrer serveur
npm run dev

# 3. Aller à Console Comptable
http://localhost:3000/console/accounting

# 4. Sélectionner un incident
# 5. Compléter wizard 4 étapes
# 6. Vérifier que ça finalise sans erreur
```

### Étape 4: Vérifier DB

```bash
npm exec tsx scripts/check-responsibilities.ts
```

Devrait montrer:
```
Stage: client_payment_pending
Holder Role: accounting  ← (pas 'receivables')
```

---

## 📝 Rationale

### Pourquoi 'accounting' au lieu de 'receivables'?

**Conceptuellement**:
- 'accounting' = département/team
- 'receivables' = sous-fonction du département

**En pratique**:
- Le `stage = 'client_payment_pending'` indique déjà que c'est la tâche "recevables"
- Pas besoin d'un role séparé
- Simplifie l'architecture

**Avantages**:
- ✅ Pas de migration DB requise
- ✅ Cohérent avec roles existants
- ✅ Plus simple à comprendre
- ✅ Fonctionne immédiatement

### Dashboard Recevables (Sprint 4)

Le futur dashboard pourra quand même filtrer:
```typescript
// Trouver tous les incidents en attente de paiement
const receivables = await db
  .select()
  .from(responsibilityChain)
  .where(
    and(
      eq(responsibilityChain.stage, 'client_payment_pending'),
      eq(responsibilityChain.currentHolderRole, 'accounting')
    )
  );
```

Le `stage` suffit pour identifier les recevables.

---

## 🔄 Alternative (Si Vraiment Besoin de 'receivables')

Si l'équipe insiste pour avoir un role 'receivables' distinct:

### Étape 1: Éditer Schema

**Fichier**: `db/schema.ts`

**Ligne ~557**, ajouter 'receivables':

```typescript
currentHolderRole: text('current_holder_role', { 
  enum: [
    'dispatcher', 
    'tech', 
    'client', 
    'accounting', 
    'receivables',  // ← AJOUTER ICI
    'aviseur', 
    'admin'
  ] 
}).notNull(),
```

### Étape 2: Générer Migration

```bash
npm run db:generate
```

Drizzle va créer une migration pour modifier l'enum.

### Étape 3: Appliquer Migration

```bash
npm run db:push
```

### Étape 4: Tester

Comme solution recommandée.

---

## ⚠️ Attention

### Si vous choisissez 'receivables' comme role distinct:

**Question**: Quel user sera assigné?
- Option A: Un user spécifique avec role='accounting' (ex: "Marie, Recevables")
- Option B: Un user virtuel "Recevables Team"
- Option C: Utiliser `currentHolder = null` et filter par role seulement

**Recommandation**: Clarifier ce point avant d'ajouter le role.

Pour l'instant, **utiliser 'accounting' est plus simple et évite ces questions**.

---

## 📊 Checklist

```
🔴 URGENT
[ ] Éditer route.ts ligne 160: 'receivables' → 'accounting'
[ ] Éditer route.ts ligne 169: update console log
[ ] Tester API finalize avec incident test
[ ] Vérifier aucune erreur SQL

🟡 DOCUMENTATION
[ ] Mettre à jour project_rules.md
[ ] Clarifier que 'receivables' = stage, pas role
[ ] Documenter pattern dans DRIZZLE_PATTERNS.md

🟢 SPRINT 4 PREP
[ ] Créer RECEIVABLES_DASHBOARD_SPEC.md
[ ] Définir comment filtrer par stage
[ ] Designer heatmap avec stage + dueDate
```

---

## 🎯 Temps Estimé

**Solution Recommandée**: 5 minutes  
**Alternative avec migration**: 15 minutes  
**Testing complet**: 10 minutes

**Total**: 15-30 minutes max

---

**GO FIX IT NOW!** 🚀
