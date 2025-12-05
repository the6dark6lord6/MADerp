# 🔧 Modifications Modal Facture - Shop Supplies Dynamique

**Fichier**: `components/accounting/InvoiceGeneratorModal.tsx`

---

## ✅ Ce Qui Est Déjà Fait

1. ✅ Taux $135/h (dans `lib/types/billing.ts`)
2. ✅ API preview génère 4 lignes dont shop supplies
3. ✅ Inputs éditables clavier pour quantité
4. ⚠️ Prix éditable SEULEMENT avec spinners (à fixer)

---

## 🎯 Modifications Requises

### Modification 1: Séparer Lignes Éditables vs Auto-Calculées

**Ligne ~35** - Remplacer:
```typescript
const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([]);
```

Par:
```typescript
const [editableLines, setEditableLines] = useState<InvoiceLineItem[]>([]);
```

---

### Modification 2: Shop Supplies Dynamique (comme Excel)

**Après les useState, ajouter**:
```typescript
// Shop Supplies - Calculé en temps réel comme Excel
const shopSuppliesLine = useMemo((): InvoiceLineItem => {
  const includedEditable = editableLines.filter(item => includedLines.has(item.id));
  const subtotal = includedEditable.reduce((sum, item) => sum + item.totalCents, 0);
  const amount = Math.round(subtotal * 0.03);
  
  return {
    id: 'shop-supplies-auto',
    type: 'materials',
    description: 'Shop Supplies (3% auto-calculé en temps réel)',
    quantity: 1,
    unitPriceCents: amount,
    totalCents: amount,
    taxable: true,
    metadata: { isAutoCalculated: true, baseAmount: subtotal },
  };
}, [editableLines, includedLines]);

// Combine toutes les lignes
const allLines = useMemo(() => {
  return [...editableLines, shopSuppliesLine];
}, [editableLines, shopSuppliesLine]);
```

---

### Modification 3: Recalculer Totals avec TOUTES Lignes

**Remplacer le useMemo totals**:
```typescript
const totals = useMemo(() => {
  const included = allLines.filter(item => 
    item.metadata?.isAutoCalculated || includedLines.has(item.id)
  );
  return calculateInvoiceTotal(included, adjustments, discount, DEFAULT_BILLING_RATES);
}, [allLines, adjustments, discount, includedLines]);
```

---

### Modification 4: Update Functions

**updateLine** - Remplacer `setLineItems` par `setEditableLines`:
```typescript
const updateLine = (id: string, updates: Partial<InvoiceLineItem>) => {
  setEditableLines(prev => prev.map(item => {
    if (item.id !== id) return item;
    const updated = { ...item, ...updates };
    if (updates.quantity !== undefined || updates.unitPriceCents !== undefined) {
      updated.totalCents = Math.round(updated.quantity * updated.unitPriceCents);
    }
    return updated;
  }));
};
```

**addLine** - Remplacer `setLineItems`:
```typescript
const addLine = () => {
  const newLine: InvoiceLineItem = {
    id: `line-${Date.now()}`,
    type: 'custom',
    description: 'Nouvelle ligne',
    quantity: 1,
    unitPriceCents: 0,
    totalCents: 0,
    taxable: true,
  };
  setEditableLines(prev => [...prev, newLine]);
  setIncludedLines(prev => new Set([...prev, newLine.id]));
};
```

**removeLine** - Remplacer `setLineItems`:
```typescript
const removeLine = (id: string) => {
  setEditableLines(prev => prev.filter(item => item.id !== id));
  setIncludedLines(prev => {
    const newSet = new Set(prev);
    newSet.delete(id);
    return newSet;
  });
};
```

---

### Modification 5: Fetch Sépare Éditables

**Dans useEffect fetch, ligne ~50**:
```typescript
if (data.lineItems && data.lineItems.length > 0) {
  // Sépare éditables des auto-calculated
  const editable = data.lineItems.filter((item: InvoiceLineItem) => 
    !item.metadata?.isAutoCalculated
  );
  setEditableLines(editable);  // ← Pas setLineItems
  
  const included = new Set(editable.map((item: InvoiceLineItem) => item.id));
  setIncludedLines(included);
}
```

---

### Modification 6: Render avec allLines

**Dans le map, ligne ~220**:
```typescript
{allLines.map((item) => {  // ← Pas lineItems
  const isIncluded = item.metadata?.isAutoCalculated || includedLines.has(item.id);
  const isAuto = item.metadata?.isAutoCalculated;
  
  return (
    <div className={/* ... */} style selon isAuto>
      {/* Checkbox OU icon Calculator si auto */}
      {isAuto ? (
        <div className="w-5 h-5 flex items-center justify-center">
          <Calculator className="w-4 h-4 text-blue-600" />
        </div>
      ) : (
        <input type="checkbox" /* ... */ />
      )}
      
      {/* Tous les inputs: disabled={isAuto || !isIncluded} */}
      {/* ... */}
    </div>
  );
})}
```

---

### Modification 7: Generate avec allLines

**Dans handleGenerate**:
```typescript
const finalLines = allLines.filter(item =>   // ← Pas lineItems
  item.metadata?.isAutoCalculated || includedLines.has(item.id)
);
```

---

## 🎨 UI pour Shop Supplies

**Ligne auto-calculée** (fond bleu):
```
┌────────────────────────────────────────────────────────┐
│ 🧮 Matériaux  Shop Supplies (3% auto...)  1  $15.98  $ │
│    (Background bleu clair, texte italic, pas de X)      │
└────────────────────────────────────────────────────────┘
```

**CSS**:
```typescript
className={`
  ${isAuto ? 'bg-blue-50 border-blue-300' : 'bg-slate-50 border-slate-200'}
`}
```

---

## ✅ Résultat Attendu

**Change main-d'œuvre 3h → 4h**:
```
Before:
Main-d'œuvre: 3h @ $135 = $405
Déplacement: 85km @ $1.50 = $127.50
Shop Supplies: $15.98 (3% × $532.50)
─────────────
Sous-total: $548.48

After (instant):
Main-d'œuvre: 4h @ $135 = $540 ← Édité
Déplacement: 85km @ $1.50 = $127.50
Shop Supplies: $20.03 (3% × $667.50) ← Auto-recalculé!
─────────────
Sous-total: $687.53 ← Mis à jour
```

**Comme Excel - Zero intervention manuelle!** ✨

---

## 🚀 Test Après Modifications

```
1. Open modal
2. Voir 4 lignes:
   ☑ Main-d'œuvre
   ☑ Déplacement  
   🧮 Shop Supplies (bleu, icon calculator)
   ☑ Frais Service

3. Change heures 3 → 4
4. Shop Supplies recalcule INSTANT
5. Total update INSTANT

Comme Excel! 🎉
```

---

**Fichier de référence complet**: `InvoiceGeneratorModal_new.tsx` (créé mais pas appliqué)

**Alternative**: Copier tout le contenu de `_new.tsx` dans le fichier principal.
