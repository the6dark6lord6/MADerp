# Suppression Placeholders - Modal Incident 🧹

**Date**: 2025-11-21  
**Status**: DONE  
**Raison**: Tests avec données réelles uniquement (boutons debug)

---

## 🎯 Objectif

Retirer tous les placeholders du modal de création d'incident pour forcer l'utilisation de vraies données via les boutons debug.

---

## ✅ Placeholders Retirés

### Étape 1: Entreprise
- ~~`placeholder="Ex: Transport ABC Inc."`~~ → Nom entreprise
- ~~`placeholder="819-555-0199"`~~ → Téléphone entreprise
- ~~`placeholder="contact@transportabc.com"`~~ → Email entreprise

### Étape 2: Contacts
- ~~`placeholder="Marc Tremblay"`~~ → Nom appelant
- ~~`placeholder="819-555-1234"`~~ → Téléphone appelant
- ~~`placeholder="Sophie Gagnon"`~~ → Contact sur place
- ~~`placeholder="819-555-5678"`~~ → Téléphone contact
- ~~`placeholder="Jean Bolduc"`~~ → Responsable
- ~~`placeholder="819-555-9999"`~~ → Téléphone responsable

### Étape 3: Localisation
- ~~`placeholder="Ex: 123 Rue Principale, Rouyn-Noranda, QC"`~~ → Adresse
- ~~`placeholder="Latitude (48.2426)"`~~ → GPS manuel lat
- ~~`placeholder="Longitude (-79.0219)"`~~ → GPS manuel lng

### Étape 4: Types de Bris
- ~~`placeholder="Ex: Système hydraulique défaillant"`~~ → Premier type
- ~~`placeholder="Type de bris additionnel"`~~ → Types additionnels
- ~~`placeholder="Détails additionnels: symptômes, circonstances, observations..."`~~ → Description

### Étape 5: Facturation
- ~~`placeholder="facturation@transportabc.com"`~~ → Email facturation
- ~~`placeholder="819-555-1234"`~~ → SMS facturation

---

## 📋 Total: 16 Placeholders Retirés

---

## 🎨 Avant/Après

### Avant (Avec Placeholders)
```
┌─────────────────────────────────┐
│ Nom de l'entreprise             │
│ ┌─────────────────────────────┐ │
│ │ Ex: Transport ABC Inc.      │ │ ← Placeholder
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

### Après (Sans Placeholders)
```
┌─────────────────────────────────┐
│ Nom de l'entreprise             │
│ ┌─────────────────────────────┐ │
│ │                             │ │ ← Vide, pas de hint
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

---

## 🎯 Rationale

### Pourquoi Retirer les Placeholders?

**1. Tests Plus Rigoureux**
- Force l'utilisation de vraies données
- Évite la "triche" avec des exemples
- Valide que les boutons debug fonctionnent

**2. UX Production**
- Pas de confusion avec données fictives
- Champs visuellement propres
- Focus sur les labels seulement

**3. Validation Réelle**
- Teste la validation avec champs vides
- Vérifie que les messages d'erreur apparaissent
- Assure que l'auto-format fonctionne (téléphone)

---

## 🧪 Impact sur Tests

### Avant (Avec Placeholders)
- Utilisateur pouvait "deviner" le format attendu
- Confusion possible: placeholder = valeur par défaut?
- Tests biaisés par les exemples

### Après (Sans Placeholders)
- **Boutons debug obligatoires** pour remplir
- Validation stricte des champs vides
- Tests reflètent vraie utilisation

---

## 🔧 Boutons Debug Disponibles

Les placeholders sont retirés mais les **boutons debug restent**:

```typescript
// Dans le modal (mode dev)
<button onClick={fillTestData}>
  🧪 Remplir Test
</button>
```

**Données de test injectées**:
- Compagnie: Transport ABC
- Appelant: Marc Tremblay (819-555-1234)
- Adresse: Val-d'Or, QC
- GPS: Déduit via Mapbox
- Type bris: Hydraulique
- Facturation: Email

---

## 🎨 Labels Restent

Les **labels** sont toujours là pour guider:

```tsx
<label className="block text-sm font-medium text-slate-700 mb-1">
  Nom de l'entreprise (ou particulier)
</label>
<input
  type="text"
  value={form.companyName}
  onChange={(e) => handleChange('companyName', e.target.value)}
  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
  // ✅ Pas de placeholder
/>
```

**Guidage via**:
- Labels clairs
- Tooltips (si ajoutés)
- Messages de validation
- Breadcrumb des étapes

---

## 💡 Alternatives au Placeholder

Si besoin d'aide visuelle sans placeholder:

### 1. Helper Text (Sous le Champ)
```tsx
<input ... />
<p className="text-xs text-slate-500 mt-1">
  Format: XXX-XXX-XXXX (10 chiffres)
</p>
```

### 2. Tooltip Icon
```tsx
<label>
  Téléphone
  <button className="ml-1" title="Format: 819-555-1234">
    ℹ️
  </button>
</label>
```

### 3. Inline Format Example (Si Vide)
```tsx
{!form.companyPhone && (
  <div className="text-xs text-slate-400 absolute right-2 top-2">
    Ex: 819-555-1234
  </div>
)}
```

---

## 🔄 Si Besoin de Réactiver

Pour réactiver un placeholder spécifique:

```typescript
// Exemple: Réactiver placeholder adresse
<input
  type="text"
  value={form.locationAddress}
  onChange={...}
  placeholder="Ex: 123 Rue Principale, Rouyn-Noranda, QC"  // ← Ajouter
/>
```

Mais pour l'instant: **AUCUN placeholder** = tests propres avec boutons debug seulement.

---

## ✅ Checklist

- [x] Retirer placeholders Entreprise (3)
- [x] Retirer placeholders Contacts (6)
- [x] Retirer placeholders Localisation (3)
- [x] Retirer placeholders Types de Bris (3)
- [x] Retirer placeholders Facturation (2)
- [x] Vérifier aucun placeholder restant
- [x] Tester modal avec champs vides
- [x] Vérifier boutons debug fonctionnent

---

**Status**: ✅ COMPLETE

Tous les placeholders retirés. Modal prêt pour tests avec données réelles uniquement via boutons debug.

**Test**: Ouvre modal → Tous les champs sont vides → Utilise boutons debug pour remplir! 🎯
