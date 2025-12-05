# 🔬 Test Iteration Modal - 2 Minutes

## 🚀 Quick Test

### 1. Start Pool

```
http://localhost:3000/intervention/c2NI2AVhA_HgpxSiOaZtG
```

**Scroll vers section "Actions"**:
- Click "Commencer le pool diagnostic-réparation"
- → State passe à POOL_ACTIVE
- → Section Pool apparaît en haut

### 2. Open Iteration Modal

**2 façons**:

**A. Bouton Pool** (recommandé):
- Section "Pool Diagnostic-Réparation"
- En bas: "🔬 Soumettre Itération #1"
- Click → Modal s'ouvre ✨

**B. Debug Button**:
- Panel violet
- Click "🔬 Iteration"
- → Modal s'ouvre

### 3. Remplir Form

**Mode**: Diagnostic (déjà sélectionné)

**Hypothèse**:
```
Alternateur défectueux - voltage anormal
```

**Test effectué**:
```
Mesuré voltage batterie et alternateur avec multimètre
```

**Résultat**: Click "✗ Échec"

**Notes**:
```
Voltage OK, pas l'alternateur. Essayer courroie.
```

**Submit**: Click "📝 Soumettre Itération"

### 4. Vérifier

**Modal se ferme** ✅

**Console logs**:
```
📝 Iteration submitted: {...}
✅ Iteration saved successfully!
```

**Section Itérations mise à jour**:
```
#1 - Diagnostic - ✗ Échec (Xmin)
     Alternateur défectueux
```

### 5. Nouvelle Itération (Success!)

- Click "🔬 Soumettre Itération #2"
- Hypothèse: "Courroie alternateur pétée"
- Test: "Inspection visuelle courroie"
- Outcome: Click "✓ Succès" (vert!)
- Submit: "✓ Soumettre (Succès!)" (bouton vert)

**Alert**: "✅ Excellent! Solution trouvée!"

---

## ✅ Success Criteria

- [ ] Modal s'ouvre
- [ ] Mode toggle fonctionne
- [ ] Placeholders changent
- [ ] Outcome buttons fonctionnent
- [ ] Submit avec validation
- [ ] Iteration sauvée
- [ ] Liste mise à jour
- [ ] Alert si success

**Total: 2 minutes de test!**

---

**Test now!** 🚀
