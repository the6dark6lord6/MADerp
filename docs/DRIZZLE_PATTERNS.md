# Drizzle ORM - Patterns & Gotchas

Guide des patterns découverts et des pièges à éviter lors de l'utilisation de Drizzle ORM avec SQLite.

---

## 1. Integer Timestamps

### ❌ Pattern Incorrect
```typescript
import { db } from '@/lib/db';
import { table } from '@/db/schema';

const timestamp = Math.floor(Date.now() / 1000);

await db.insert(table).values({
  createdAt: timestamp  // ❌ TypeError: value.getTime is not a function
});
```

### ✅ Pattern Correct
```typescript
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';  // ⚠️ Import crucial
import { table } from '@/db/schema';

const timestamp = Math.floor(Date.now() / 1000);

await db.insert(table).values({
  createdAt: sql`${timestamp}`  // ✅ Utiliser sql template
});
```

### Pourquoi?
Drizzle définit les integer timestamps comme:
```typescript
createdAt: integer('createdAt', { mode: 'timestamp' })
```

Le `mode: 'timestamp'` fait que TypeScript attend un `Date`, mais SQL attend un `INTEGER`.
Le template `sql\`${value}\`` permet de bypasser la validation TypeScript et passer directement la valeur à SQL.

---

## 2. OrderBy Syntax

### ❌ Pattern Incorrect
```typescript
import { db } from '@/lib/db';
import { table } from '@/db/schema';

const results = await db
  .select()
  .from(table)
  .orderBy(table.createdAt);  // ❌ Syntaxe invalide
```

### ✅ Pattern Correct
```typescript
import { db } from '@/lib/db';
import { asc, desc } from 'drizzle-orm';  // ⚠️ Import requis
import { table } from '@/db/schema';

// Tri ascendant
const results = await db
  .select()
  .from(table)
  .orderBy(asc(table.createdAt));  // ✅ Correct

// Tri descendant
const results = await db
  .select()
  .from(table)
  .orderBy(desc(table.createdAt));  // ✅ Correct

// Multiple colonnes
const results = await db
  .select()
  .from(table)
  .orderBy(asc(table.category), desc(table.createdAt));  // ✅ Correct
```

---

## 3. Naming Conventions (Snake_Case vs camelCase)

### ⚠️ Problème
Incohérence entre le schema TypeScript et les colonnes SQL réelles peut causer des erreurs:
```
SQLITE_ERROR: no such column: createdAt
```

### ✅ Recommandation
**Toujours spécifier le nom de colonne SQL explicitement** (même si identique):

```typescript
export const user = sqliteTable('user', {
  // TypeScript property: camelCase (pour le code)
  // SQL column name: snake_case (standard SQL)
  id: text('id').primaryKey(),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
  emailVerified: integer('email_verified', { mode: 'boolean' }),
});
```

### Mapping
```typescript
// Dans le code TypeScript:
user.createdAt  // ✅ camelCase

// Dans la DB SQLite:
-- created_at  ✅ snake_case
```

Drizzle fait automatiquement le mapping entre les deux.

---

## 4. Foreign Keys

### ❌ Pattern Incorrect
```typescript
import { db } from '@/lib/db';
import { responsibilityChain } from '@/db/schema';

await db.insert(responsibilityChain).values({
  currentHolder: 'accounting',  // ❌ Foreign key constraint failed
});
```

### ✅ Pattern Correct
```typescript
import { db } from '@/lib/db';
import { user, responsibilityChain } from '@/db/schema';

// 1. Récupérer un user ID valide
const users = await db.select().from(user).limit(1);
const userId = users[0].id;

// 2. Utiliser le user ID réel
await db.insert(responsibilityChain).values({
  currentHolder: userId,  // ✅ UUID valide qui existe dans la table user
});
```

### Définition du Schema
```typescript
export const responsibilityChain = sqliteTable('responsibility_chain', {
  currentHolder: text('current_holder')
    .notNull()
    .references(() => user.id),  // Foreign key vers user.id
});
```

---

## 5. Boolean Values (SQLite)

SQLite n'a pas de type BOOLEAN natif, il utilise INTEGER (0 ou 1).

### ✅ Pattern Correct
```typescript
// Schema definition
export const table = sqliteTable('table_name', {
  isActive: integer('is_active', { mode: 'boolean' })
    .notNull()
    .default(false),
});

// Insert/Update
await db.insert(table).values({
  isActive: true,   // ✅ Drizzle convertit en 1
});

await db.insert(table).values({
  isActive: 0,      // ✅ Aussi valide (directement SQLite)
});

// Query
const active = await db
  .select()
  .from(table)
  .where(eq(table.isActive, true));  // ✅ Drizzle gère la conversion
```

---

## 6. JSON Columns

### Schema Definition
```typescript
export const table = sqliteTable('table_name', {
  metadata: text('metadata', { mode: 'json' }),
  context: text('context', { mode: 'json' }),
});
```

### ✅ Usage Correct
```typescript
// Insert
await db.insert(table).values({
  metadata: { key: 'value', count: 42 },  // ✅ Auto-stringified
});

// Query
const row = await db.select().from(table).where(eq(table.id, 'x'));
const metadata = row[0].metadata;  // ✅ Type: any (parsed JSON)

// Avec type safety
interface Metadata {
  key: string;
  count: number;
}

const typedMetadata = row[0].metadata as Metadata;  // ✅ Type assertion
```

### ⚠️ Attention
```typescript
// Le type TypeScript est 'any', donc pas de validation
// Si vous stockez du JSON, définir une interface séparée
```

---

## 7. Migrations

### ⚠️ Problème de Renommage
Drizzle ne gère pas bien le renommage de colonnes dans SQLite:

```bash
$ drizzle-kit push

# Drizzle demande: Rename ou Create?
? Is createdAt column in invoice table created or renamed?
  > + createdAt              create column
    ~ created_at › createdAt rename column
```

Si vous choisissez "rename", Drizzle peut essayer d'utiliser la nouvelle colonne avant de la créer → Erreur SQL.

### ✅ Solution
1. **Créer nouvelle colonne** (pas renommer)
2. **Copier les données manuellement**
3. **Optionnel: Supprimer l'ancienne colonne**

```typescript
// Script manuel
await db.run(sql`ALTER TABLE table ADD COLUMN createdAt INTEGER`);
await db.run(sql`UPDATE table SET createdAt = created_at`);
// Optionnel:
// await db.run(sql`ALTER TABLE table DROP COLUMN created_at`);
```

---

## 8. SQL Raw Queries

Parfois nécessaire pour contourner les limitations de Drizzle.

### ✅ Usage
```typescript
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';

// Query simple
const result = await db.run(sql`SELECT * FROM users WHERE id = 'abc'`);

// Query avec paramètres
const userId = 'xyz';
const result = await db.run(sql`SELECT * FROM users WHERE id = ${userId}`);

// Query avec template littéral
const tableName = 'users';
const result = await db.run(sql.raw(`SELECT * FROM ${tableName}`));

// PRAGMA (info table)
const pragma = await db.run(sql`PRAGMA table_info(users)`);
const columns = pragma.rows?.map((r: any) => r.name) || [];
```

### ⚠️ Sécurité
- Utiliser `sql\`...\`` avec interpolation pour les valeurs
- Utiliser `sql.raw()` seulement si absolument nécessaire
- Ne JAMAIS interpoler input utilisateur dans `sql.raw()`

---

## 9. Transactions

### ✅ Pattern Correct
```typescript
import { db } from '@/lib/db';

await db.transaction(async (tx) => {
  // Toutes les opérations dans cette fonction sont transactionnelles
  await tx.insert(table1).values({ ... });
  await tx.update(table2).set({ ... }).where(...);
  
  // Si une erreur est throw, tout est rollback automatiquement
  if (someCondition) {
    throw new Error('Rollback transaction');
  }
  
  // Si la fonction complète sans erreur, commit automatique
});
```

---

## 10. Select Spécifique vs Select *

### ❌ Éviter Select *
```typescript
// Charge toutes les colonnes (peut inclure des BLOB, JSON volumineux, etc.)
const rows = await db.select().from(table);
```

### ✅ Select Spécifique
```typescript
// Sélectionne seulement les colonnes nécessaires
const rows = await db
  .select({
    id: table.id,
    name: table.name,
    email: table.email,
  })
  .from(table);

// Avec alias
const rows = await db
  .select({
    userId: table.id,
    fullName: table.name,
  })
  .from(table);
```

### Performance
- Réduit la bande passante DB
- Plus rapide pour les tables larges
- Meilleur pour les APIs (évite d'exposer des colonnes sensibles)

---

## 11. Relations & Joins

### One-to-Many
```typescript
// Fetch user avec ses incidents
const result = await db
  .select({
    user: user,
    incident: incident,
  })
  .from(user)
  .leftJoin(incident, eq(incident.assignedTechId, user.id));

// Regrouper manuellement
const usersWithIncidents = result.reduce((acc, row) => {
  const userId = row.user.id;
  if (!acc[userId]) {
    acc[userId] = {
      ...row.user,
      incidents: [],
    };
  }
  if (row.incident) {
    acc[userId].incidents.push(row.incident);
  }
  return acc;
}, {} as Record<string, any>);
```

### Many-to-One (Simple)
```typescript
// Fetch incident avec son tech
const result = await db
  .select({
    incident: incident,
    tech: user,
  })
  .from(incident)
  .leftJoin(user, eq(user.id, incident.assignedTechId));

// Déjà dans le format voulu (1 incident = 1 tech)
```

---

## 12. Where Conditions

### Opérateurs de Base
```typescript
import { eq, ne, gt, gte, lt, lte, like, ilike, isNull, isNotNull } from 'drizzle-orm';

// Égalité
.where(eq(table.id, 'abc'))

// Différence
.where(ne(table.status, 'cancelled'))

// Comparaisons
.where(gt(table.amount, 100))
.where(gte(table.createdAt, timestamp))
.where(lt(table.count, 50))

// Pattern matching
.where(like(table.name, '%John%'))
.where(ilike(table.email, '%@gmail.com'))  // Case insensitive

// Null checks
.where(isNull(table.deletedAt))
.where(isNotNull(table.assignedTechId))
```

### Conditions Multiples
```typescript
import { and, or } from 'drizzle-orm';

// AND
.where(and(
  eq(table.status, 'active'),
  gt(table.amount, 100),
  isNull(table.deletedAt)
))

// OR
.where(or(
  eq(table.role, 'admin'),
  eq(table.role, 'superadmin')
))

// Combiné
.where(and(
  eq(table.status, 'active'),
  or(
    eq(table.role, 'admin'),
    eq(table.role, 'superadmin')
  )
))
```

---

## 📚 Ressources

- [Drizzle ORM Docs](https://orm.drizzle.team/)
- [SQLite Data Types](https://www.sqlite.org/datatype3.html)
- [Drizzle Discord](https://discord.gg/drizzle) - Support communautaire

---

## ✅ Checklist Avant Commit

Avant de commiter du code utilisant Drizzle:

- [ ] Integer timestamps utilisent `sql\`${ts}\``
- [ ] OrderBy utilise `asc()` ou `desc()`
- [ ] Foreign keys référencent des IDs valides
- [ ] Colonnes SQL en snake_case (convention)
- [ ] Properties TypeScript en camelCase (convention)
- [ ] Migrations testées sur une copie de la DB
- [ ] Pas de `select()` sans colonnes spécifiques (sauf si vraiment nécessaire)
- [ ] Conditions WHERE avec `eq`, `and`, `or` (pas de comparaisons JS)
- [ ] Transactions pour opérations multi-tables

---

**Date de création**: 2025-11-20  
**Dernière mise à jour**: 2025-11-20  
**Contributeurs**: David (Mad Services)
