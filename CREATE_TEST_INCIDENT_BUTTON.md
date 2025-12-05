# Bouton Créer Incident Test — Retiré

**Date retrait**: 2025-11-16  
**Raison**: Nous utilisons maintenant le vrai flux dispatcher → assignation tech (ou les scripts CLI) pour générer des interventions. Les faux incidents créés côté tech brouillaient les tests et contournent la responsabilité dispatch.

**Statut**: ❌ Supprimé (API + page + bouton)

---

## ❌ Ce qui a été retiré

### 1. API `/api/incidents/create-test`

Supprimée. Tous les incidents doivent passer par `/api/dispatcher/incidents` (formulaire dispatcher) ou les scripts `scripts/create-test-incident*.ts`.

### 2. Page `/tech/create-test`

Bouton flottant + et page automatique supprimés. L’entrée principale pour créer une fiche est maintenant le bouton « + Nouvelle fiche » dans `DispatcherConsole`.

### 3. Bouton flottant sur `/tech`

Supprimé pour éviter la confusion côté tech (un tech réel ne crée pas sa propre fiche).

---

## ✅ Comment créer un incident de test maintenant

1. **Depuis la console dispatcher** (`/dispatcher`)  
   - Cliquez « + Nouvelle fiche »  
   - Remplissez les infos réelles  
   - Assignez un technicien (ou vous-même si superadmin)  
   - Le tech reçoit une proposition à accepter

2. **Scripts CLI** (toujours disponibles)  
   - `npx tsx scripts/create-test-incident.ts`  
   - `npx tsx scripts/create-test-incident-with-timer.ts`

3. **Superadmin** peut aussi s’assigner via la console dispatcher (les routes d’assignation acceptent `role === 'superadmin'`).

---

## 📋 Notes

- Le commit actuel supprime les fichiers `app/api/incidents/create-test/route.ts` et `app/tech/create-test/page.tsx`, ainsi que le FAB dans `app/tech/page.tsx`.
- Toute documentation ou spec qui faisait référence à ce bouton doit désormais pointer vers le flux dispatcher.
- Pour des tests automatisés, préférez les scripts CLI (ils respectent l’état réel de la state machine).

## Production Considerations

### Remove for Production

**This is MVP/Testing feature only!**

In production:
1. Remove FAB button from tech dashboard
2. Remove /tech/create-test page
3. Remove /api/incidents/create-test endpoint
4. Or gate behind `process.env.NODE_ENV === 'development'`

**Code to add**:
```tsx
// app/tech/page.tsx
{process.env.NODE_ENV === 'development' && (
  <div className="fixed bottom-6 right-6">
    <Link href="/tech/create-test">
      <span className="text-2xl">+</span>
    </Link>
  </div>
)}
```

---

## Files Created/Modified

### Created
- ✅ `app/api/incidents/create-test/route.ts` - API endpoint
- ✅ `scripts/create-test-incident-with-timer.ts` - CLI script
- ✅ `CREATE_TEST_INCIDENT_BUTTON.md` - This doc

### Modified
- ✅ `app/tech/create-test/page.tsx` - Call API instead of alert

### Already Exists
- ✅ `app/tech/page.tsx` - FAB button already there

---

## ✅ Status: Complete

Bouton + bleu maintenant fonctionnel:
- ✅ Visible sur dashboard tech
- ✅ Crée incident via API
- ✅ Timer démarre dès création
- ✅ Redirect automatique
- ✅ Données aléatoires
- ✅ State machine initialisé

**Test it NOW**:
1. Go to: http://localhost:3000/tech
2. Click blue + button (bottom right)
3. Wait for auto-creation
4. See new intervention with timer ticking! ⏱️

**Go!** 🚀
