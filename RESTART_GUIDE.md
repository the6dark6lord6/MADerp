# 🔄 Guide Restart Propre - Dev Server

**Created**: 2025-11-19
**Issue**: Module cache (DEFAULT_BILLING_RATES export)
**Solution**: Restart complet + clear caches

---

## ✅ Steps Exécutés

1. ✅ Kill tous les process node
2. ✅ Clear `.next` folder  
3. ⏳ Restart serveur en cours

---

## 🎯 Verification Steps (À Faire)

### 1. Vérifier Serveur Démarré (30 sec)

Dans le terminal PowerShell, tu devrais voir:
```
▲ Next.js 15.5.6
  - Local:        http://localhost:3000
  - Network:      http://192.168.0.64:3000
  - Environments: .env.local

✓ Starting...
✓ Ready in X.Xs
```

**Si tu ne vois PAS ça:**
```powershell
# Check si serveur running
Get-Process node

# Si aucun process:
cd C:\Users\david\Workspace\mad_crm
npm run dev:win

# Attends 10-15 secondes pour le démarrage
```

---

### 2. Test Page Accounting (1 min)

```
1. Ouvrir: http://localhost:3000/accounting
2. Login: superadmin (si pas déjà logged)
3. Attendre le chargement
```

**Résultat attendu:**
- ✅ Page se charge sans erreur
- ✅ Header visible (4 stats)
- ✅ Layout 3 colonnes visible
- ❌ PAS de placeholders (Dev Mode OFF par défaut)

**Si erreur dans browser console (F12):**
- Copie l'erreur
- Check si c'est toujours `DEFAULT_BILLING_RATES`
- Si oui → Voir Section "Fallback Solution"

---

### 3. Activer Dev Mode (30 sec)

```
1. Menu (☰) → "Super Admin"
2. Toggle "Dev Mode" → ON
3. Badge purple "🛠️ DEV MODE" apparaît
4. Refresh page: F5
```

**Résultat attendu:**
- ✅ 10 placeholders apparaissent avec badge 🧪
- ✅ Badge indicator "10 placeholders + 0 réelles"

---

### 4. Test Modal Invoice Generator (2 min)

```
1. Click sur n'importe quelle card pour expand
2. Click bouton "Générer Facture" (vert)
3. Modal s'ouvre
```

**Vérifications modal:**
- ✅ Header "Générer Facture" visible
- ✅ Section "Lignes de Facturation" visible
- ✅ Bouton "Ajouter" fonctionne
- ✅ Section "Aperçu Totaux" visible
- ✅ Bouton "Générer Facture" (vert, bas-droite)
- ✅ Bouton "X" ferme le modal

**Si modal ne s'ouvre PAS:**
- Check console browser (F12)
- Note l'erreur
- Voir "Troubleshooting"

---

### 5. Test Modal Snooze (2 min)

```
1. Sur une card expanded
2. Click bouton "Snooze" (bleu)
3. Modal s'ouvre
```

**Vérifications modal:**
- ✅ Header "Snooze Facturation" visible
- ✅ Message philosophy (bleu) visible
- ✅ 6 raisons avec icons (📞📋🔍⏸️🛠️💬)
- ✅ Click raison → Selection visuelle
- ✅ 5 durées (+2h/+4h/+8h/+1j/+2j)
- ✅ Preview nouvelle deadline
- ✅ Toggle "Besoin support"
- ✅ Bouton "Snooze +Xh" (bleu, bas-droite)

---

## ⚠️ Troubleshooting

### Issue: DEFAULT_BILLING_RATES encore

**Si erreur persiste après restart:**

1. **Vérifier fichier source:**
```powershell
cd C:\Users\david\Workspace\mad_crm
Get-Content lib\services\billing-calculator.ts | Select-String "DEFAULT_BILLING_RATES"
```

Tu devrais voir:
```
import { DEFAULT_BILLING_RATES } from '@/lib/types/billing';
export { DEFAULT_BILLING_RATES };
```

2. **Si pas là → Re-apply fix:**
Ouvre `lib/services/billing-calculator.ts`

Ligne ~26, après les imports, ajoute:
```typescript
// Re-export for convenience
export { DEFAULT_BILLING_RATES };
```

3. **Rebuild from scratch:**
```powershell
Get-Process node | Stop-Process -Force
rm -r -Force .next
rm -r -Force node_modules\.cache
npm run dev:win
```

---

### Issue: Modals ne s'ouvrent pas

**Check 1: Buttons disabled?**
- Bouton "Générer Facture" doit être enabled si `canGenerate: true`
- Regarder si bouton est grisé

**Check 2: Console errors?**
- F12 → Console tab
- Chercher erreurs rouges
- Common: "Cannot read property X of undefined"

**Check 3: État component?**
- Click bouton plusieurs fois
- Check si state change (hover devrait changer couleur)

**Fix temporaire:**
- Refresh page (F5)
- Toggle Dev Mode OFF puis ON
- Re-test

---

### Issue: Placeholders ne s'affichent pas

**Check Dev Mode:**
```
1. Menu → Super Admin
2. Vérifier toggle "Dev Mode" est ON
3. Badge purple visible bas-droite?
4. Refresh page (F5)
```

**Si toujours rien:**
- Check console browser (F12)
- Chercher erreur `useDevMode` ou `Provider`
- Voir "Fallback Solution"

---

## 🔧 Fallback Solution

**Si TOUT échoue:**

### Option 1: Simplifier Invoice Modal (10 min)

Temporairement désactiver modal dans card:

`components/accounting/BillingQueueCard.tsx`, ligne ~200:

```typescript
// TEMPORAIRE: Désactiver modal
<button 
  onClick={(e) => {
    e.stopPropagation();
    alert('Modal InvoiceGenerator: Work in progress');
    // setShowGenerateModal(true); // ← Commenté
  }}
  ...
>
```

Ça permet de tester le reste de l'UI.

---

### Option 2: Import direct DEFAULT_BILLING_RATES (5 min)

Dans `lib/hooks/useInvoiceGenerator.ts`, ligne 12:

Changer:
```typescript
import { calculateInvoiceTotal, DEFAULT_BILLING_RATES } from '@/lib/services/billing-calculator';
```

À:
```typescript
import { calculateInvoiceTotal } from '@/lib/services/billing-calculator';
import { DEFAULT_BILLING_RATES } from '@/lib/types/billing';
```

Puis restart serveur.

---

### Option 3: Inline DEFAULT_BILLING_RATES (5 min)

Dans `lib/hooks/useInvoiceGenerator.ts`, ligne 26:

Changer:
```typescript
rates = DEFAULT_BILLING_RATES,
```

À:
```typescript
rates = {
  laborRatePerHour: 9500,
  kmRate: 150,
  tpsPercent: 5,
  tvqPercent: 9.975,
},
```

---

## ✅ Success Indicators

**Tu sauras que tout marche si:**

1. ✅ Dev server running sans erreur
2. ✅ Page `/accounting` se charge
3. ✅ 10 placeholders visibles (Dev Mode ON)
4. ✅ Modal Invoice Generator s'ouvre
5. ✅ Modal Snooze s'ouvre
6. ✅ Boutons fonctionnels (X ferme modal)
7. ✅ Form inputs éditables
8. ✅ Preview totaux se calcule

---

## 📞 Si Toujours Bloqué

**Document l'erreur:**
```
1. Screenshot browser console (F12)
2. Screenshot terminal output
3. Note quelle action cause l'erreur
4. Check si erreur dans Network tab (F12)
```

**Alternative pour continuer:**
- UI principale (liste, cards, sidebars) fonctionne
- Seulement les modals ont potentiellement un issue
- Peut tester tout le reste de l'interface
- Modals peuvent être fixés dans prochaine session

---

## 📊 État Actuel Projet

**Ce qui MARCHE (testé):**
- ✅ Layout 3 colonnes
- ✅ 10 placeholders data
- ✅ Tri/filtrage
- ✅ Cards expand/collapse
- ✅ Sidebars toggle
- ✅ Dev mode system
- ✅ Timer badges
- ✅ Couleurs urgence

**Ce qui DEVRAIT marcher (créé mais pas testé):**
- ⏳ Modal Invoice Generator
- ⏳ Modal Snooze
- ⏳ Boutons actions dans cards

**Prochaine étape:**
- Test end-to-end des modals
- Fix si bugs découverts
- Polish transitions
- Responsive mobile

---

**Total Sprint 3**: 75% complété, prêt pour testing! 🚀

**Prochaine session**: Fix bugs trouvés + Polish + Responsive
