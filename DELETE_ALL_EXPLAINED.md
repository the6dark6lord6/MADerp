# Delete All - Expliqué Simplement

## Réponse directe à ta question

**Ton "Delete All" efface**: ✅ Les **éléments** (données/contenu)  
**Ton "Delete All" GARDE**: ✅ L'**architecture** (structure/tables)

---

## Analogie Simple

### Database = Classeur à tiroirs

**ARCHITECTURE (Schema)**:
- Le meuble lui-même
- Les tiroirs
- Les étiquettes sur les tiroirs
- Les séparateurs dans les tiroirs

**ÉLÉMENTS (Data)**:
- Les feuilles de papier dans les tiroirs
- Les notes écrites sur les feuilles

**Ton "Delete All"**:
- ✅ Enlève toutes les feuilles (data)
- ✅ GARDE le meuble et les tiroirs (schema)

---

## Visuellement

### Database = local.db (le fichier)

```
┌─────────────────────────────────────────┐
│         local.db (DATABASE)             │
│                                         │
│  SCHEMA (architecture - GARDÉE ✅)      │
│  ┌───────────────────────────────────┐ │
│  │ Table: incident                   │ │
│  │  - Columns: id, clientCompany...  │ │ ← Structure
│  │  - Indexes: ...                   │ │
│  │  - Foreign Keys: ...              │ │
│  └───────────────────────────────────┘ │
│                                         │
│  DATA (contenu - SUPPRIMÉE ❌)          │
│  ┌───────────────────────────────────┐ │
│  │ Row 1: abc123, Test Inc, PENDING  │ │ ← Données
│  │ Row 2: def456, Acme Corp, ACTIVE  │ │
│  │ Row 3: ghi789, XYZ Ltd, COMPLETE  │ │
│  └───────────────────────────────────┘ │
│                                         │
│  APRÈS Delete All:                     │
│  ┌───────────────────────────────────┐ │
│  │ (vide)                            │ │ ← Plus de rows
│  └───────────────────────────────────┘ │
│                                         │
│  Mais table "incident" existe encore! ✅│
└─────────────────────────────────────────┘
```

---

## Ce que fait exactement ton Delete All

### Étape par étape

**1. Trouve tous les incidents**
```typescript
const incidents = await db.select().from(incident);
// Résultat: [{ id: 'abc123' }, { id: 'def456' }, ...]
```

**2. Pour CHAQUE incident, supprime les données liées**
```typescript
for (const inc of incidents) {
  // Supprime rows dans toutes les tables
  DELETE FROM billing_snooze_logs WHERE incident_id = 'abc123';
  DELETE FROM media_asset WHERE incident_id = 'abc123';
  DELETE FROM invoice WHERE incident_id = 'abc123';
  // ... etc
  DELETE FROM incident WHERE id = 'abc123';
}
```

**3. Résultat final**
```
Tables incident, media_asset, invoice, etc. → Toujours là ✅
Rows (éléments) dans ces tables → Supprimés ✅
```

---

## Comparaison: 3 niveaux de "suppression"

### Niveau 1: Soft Delete (doux)
```sql
UPDATE incident SET deleted_at = NOW() WHERE id = 'abc123';
```
- ✅ Row existe encore (cachée)
- ✅ Peut restaurer (undo)
- ✅ Audit trail complet
- **Usage**: Production (besoin undo)

### Niveau 2: Hard Delete (ton Delete All)
```sql
DELETE FROM incident WHERE id = 'abc123';
```
- ❌ Row disparaît de la table
- ❌ Irréversible (sauf backup)
- ✅ Table existe encore
- **Usage**: Dev/testing (cleanup)

### Niveau 3: Drop (nucléaire)
```sql
DROP TABLE incident;
```
- ❌ Table disparaît complètement
- ❌ Schema détruit
- ❌ Besoin migrations pour recréer
- **Usage**: Migration schema (jamais en prod!)

**Ton "Delete All" = Niveau 2** ✅ Safe pour dev

---

## Ton Workflow de Testing Idéal

### Flow complet
```
1. Tester feature
   ↓
2. Créer incidents, médias, factures
   ↓
3. Vérifier que ça marche
   ↓
4. Delete All (cleanup)
   ↓
5. DB vide MAIS tables existent
   ↓
6. Re-tester immédiatement
   (pas de setup requis!)
```

### Comparé à DROP TABLE
```
1. Tester feature
   ↓
2. DROP TABLES (casser schema)
   ↓
3. DB cassée ❌
   ↓
4. Besoin refaire migrations ⏱️ 5min
   ↓
5. Refaire init-db.ts
   ↓
6. Enfin peut re-tester 😤
```

**Ton approche est meilleure!** 🎉

---

## Vocabulaire par Contexte

### Quand tu parles de STRUCTURE
- "Schema" (architecture)
- "Table" (conteneur)
- "Column" (attribut/champ)
- "Migration" (modification structure)
- "DDL" (Data Definition Language)

### Quand tu parles de CONTENU
- "Data" (données)
- "Row" ou "Record" (élément/enregistrement)
- "Entry" (entrée)
- "Field value" (valeur d'un champ)
- "DML" (Data Manipulation Language)

### Dans ton UI
- "Incident" = 1 ROW dans table incident
- "Photo" = 1 ROW dans table media_asset
- "Facture" = 1 ROW dans table invoice
- "Supprimer incident" = DELETE 1 ROW (+ cascade)

---

## Métaphores Utiles

### Database = Bibliothèque
- **Schema**: Étagères et organisation
- **Tables**: Sections (Fiction, Science, Histoire)
- **Columns**: Attributs (Titre, Auteur, ISBN, Date)
- **Rows**: Livres individuels
- **Delete All**: Retirer tous les livres, garder les étagères

### Database = Excel
- **Database**: Le fichier .xlsx
- **Schema**: Format des feuilles (colonnes définies)
- **Table**: Une feuille (Sheet1, Sheet2)
- **Columns**: Colonnes A, B, C
- **Rows**: Lignes 1, 2, 3...
- **Delete All**: Supprimer toutes les lignes, garder les colonnes

### Database = Immeuble
- **Database**: L'immeuble complet
- **Schema**: Plan architectural (murs, pièces)
- **Tables**: Appartements
- **Columns**: Types de pièces (cuisine, chambre)
- **Rows**: Locataires et leurs meubles
- **Delete All**: Expulser tous les locataires, immeuble reste

---

## Commande Utile: Vérifier State

### Avant Delete All
```bash
# Compter rows dans incident
npm exec tsx -e "
  import {db} from './lib/db'; 
  import {incident} from './db/schema'; 
  const count = await db.select().from(incident); 
  console.log('Incidents (rows):', count.length); 
  process.exit();
"
# Output: Incidents (rows): 42
```

### Après Delete All
```bash
# Même commande
npm exec tsx -e "
  import {db} from './lib/db'; 
  import {incident} from './db/schema'; 
  const count = await db.select().from(incident); 
  console.log('Incidents (rows):', count.length); 
  process.exit();
"
# Output: Incidents (rows): 0
```

### Vérifier Schema (toujours présent)
```bash
# Liste TABLES (schema)
npm exec tsx scripts/list-tables.ts
# Output: 29 tables ✅ (même après Delete All!)
```

---

## TL;DR

**Question**: Delete All efface architecture ou éléments?

**Réponse**: ✅ **ÉLÉMENTS seulement**

**Vocabulaire précis**:
- **Schema** = Architecture/Structure (GARDÉE)
- **Data/Rows/Records** = Éléments/Contenu (SUPPRIMÉS)

**Commandes**:
- **DDL** (ALTER, CREATE, DROP) = Modifie schema
- **DML** (INSERT, UPDATE, DELETE) = Modifie data

**Ton Delete All**:
- Type: **DML** (Data Manipulation)
- Supprime: **Data** (rows/records)
- Garde: **Schema** (tables/columns)

**Safe pour testing**: ✅ OUI!

🎓 **Tu es maintenant DB fluent!**
