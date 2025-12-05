# 🔧 Fix Billing Queue - Stage Missing

**Date**: 2025-11-20 20:30  
**Problème**: Incident completed n'apparaît pas dans console comptable  
**Status**: ✅ FIXÉ

---

## 🔍 Problème Identifié

### Symptôme
- Incident complété par tech
- Transféré à billing (stage='billing_pending') ✅
- Responsibility chain OK ✅
- **Mais n'apparaît pas dans UI comptable** ❌

### Cause Root

**Le champ `stage` n'était pas retourné par l'API!**

```typescript
// Dans BillingQueueClient.tsx
const filteredItems = realItems.filter(item => item.stage === 'billing_pending');
//                                              ^^^^^^ undefined!
```

**API retournait**:
```json
{
  "incidentId": "...",
  "clientCompany": "...",
  // stage: MANQUANT! ← Problème
}
```

**Filtrage échouait**:
```typescript
undefined === 'billing_pending' // false
// Donc item filtré OUT!
```

---

## ✅ Fix Appliqué

### 1. Type BillingQueueItem

**Fichier**: `lib/types/billing.ts`

**Ajouté**:
```typescript
export interface BillingQueueItem {
  //...
  stage: string; // ← AJOUTÉ pour filtrage Facturation vs Recevables
  //...
}
```

---

### 2. API Return Value

**Fichier**: `app/api/accounting/queue/route.ts` ligne ~157

**Ajouté**:
```typescript
return {
  incidentId: resp.incidentId,
  //...
  stage: resp.stage, // ← AJOUTÉ
  receivedAt: new Date(resp.receivedAt),
  //...
}
```

---

### 3. API Query (Bonus)

**Fichier**: `app/api/accounting/queue/route.ts` ligne ~71

**Changé**:
```typescript
// AVANT
eq(responsibilityChain.stage, 'billing_pending')

// APRÈS
or(
  eq(responsibilityChain.stage, 'billing_pending'),
  eq(responsibilityChain.stage, 'client_payment_pending')
)
```

**Raison**: Comptable gère les 2 stages (Facturation ET Recevables)

---

### 4. Import or

**Fichier**: `app/api/accounting/queue/route.ts` ligne ~11

**Ajouté**:
```typescript
import { eq, and, or, isNull } from 'drizzle-orm';
//                  ^^
```

---

## 🧪 Test Validation

### Script Debug

**Créé**: `scripts/debug-billing-queue.ts`

**Résultats**:
```
✅ Incident existe: fhrPlglRUtO-UTODF2Kv7
✅ Status: completed
✅ isTestData: false (vraie intervention)
✅ Responsibility chain: billing_pending
✅ HandoffAt: NULL (actif)
✅ Filtrage fonctionne (1 résultat)
```

**Créé aussi**: `scripts/test-accounting-api.ts`

**Résultats**:
```
✅ Query retourne 1 item
✅ Stage: "billing_pending"
✅ Filtrage client: 1 item
```

---

## 🎯 Résultat

**Maintenant**:
1. API retourne items avec `stage`
2. Filtrage client `stage === 'billing_pending'` fonctionne
3. Incident apparaît dans onglet "Facturation"
4. Incident n'apparaît PAS dans onglet "Recevables" (stage différent)

**Test**:
- Refresh console comptable
- Onglet "💰 Facturation"
- Badge: (1)
- Voir incident "Vitesse Trucking"

---

## 📊 Filtrage Onglets

### Onglet Facturation
```typescript
items.filter(item => item.stage === 'billing_pending')
```

### Onglet Recevables
```typescript
items.filter(item => item.stage === 'client_payment_pending')
```

**Maintenant fonctionne** car `stage` est retourné ✅

---

## ✅ Checklist Fix

- [x] Ajouter `stage` au type BillingQueueItem
- [x] Retourner `stage` dans API
- [x] Inclure billing_pending ET client_payment dans query
- [x] Import `or` de drizzle-orm
- [x] Tester query directement
- [x] Scripts debug créés
- [x] Serveur compile

### À Tester
- [ ] Refresh console comptable
- [ ] Voir incident dans Facturation
- [ ] Vérifier badge count (1)
- [ ] Générer facture
- [ ] Vérifier switch vers Recevables

---

**Status**: ✅ FIX APPLIQUÉ

**Test**: Refresh http://localhost:3000/accounting

🔄 **Devrait apparaître maintenant!**
