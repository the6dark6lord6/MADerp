# Database 101 - Lexique et Concepts

## Réponse courte: Delete All

**Ton "Delete All" supprime**: ✅ Les **données** (rows/records)  
**Ton "Delete All" GARDE**: ✅ Le **schema** (structure/tables)

**Analogie**: 
- Schema = Plan architectural d'un immeuble (murs, pièces, structure)
- Data = Meubles et objets dans les pièces
- Delete All = Vider toutes les pièces, mais l'immeuble reste intact

---

## Hiérarchie Database (du plus grand au plus petit)

```
DATABASE (Base de données)
  └─ SCHEMA (Structure/Architecture)
      └─ TABLE (Table)
          └─ COLUMN (Colonne)
          └─ ROW/RECORD (Ligne/Enregistrement)
              └─ FIELD/VALUE (Champ/Valeur)
```

---

## 1. DATABASE (Base de données)

**Définition**: Le conteneur principal qui contient tout

**Exemple**: `local.db` (ton fichier SQLite)

**Analogie**: L'immeuble complet

**Dans ton projet**:
```
.data/local.db  ← C'est le DATABASE file
```

---

## 2. SCHEMA (Schéma)

**Définition**: La **structure** et l'**architecture** de la base de données

**Inclut**:
- Définition des tables
- Définition des colonnes (types, contraintes)
- Relations (foreign keys)
- Indexes
- Contraintes (NOT NULL, UNIQUE, DEFAULT)

**Analogie**: Le plan architectural (murs, fenêtres, portes, plomberie)

**Dans ton projet**:
```typescript
// db/schema.ts - DÉFINIT le schema
export const incident = sqliteTable('incident', {
  id: text('id').primaryKey(),
  clientCompany: text('client_company').notNull(),
  state: text('state').notNull(),
  // ... etc
});
```

**Commandes SQL qui modifient le SCHEMA**:
```sql
-- CREATE TABLE = Construire une pièce
CREATE TABLE incident (id TEXT PRIMARY KEY, ...);

-- ALTER TABLE = Rénover une pièce
ALTER TABLE incident ADD COLUMN new_field TEXT;

-- DROP TABLE = Démolir une pièce
DROP TABLE incident;
```

**Migrations**: Fichiers qui modifient le schema
```
drizzle/0000_worried_ultimo.sql  ← Crée tables (schema)
drizzle/0006_rapid_master_chief.sql  ← Ajoute colonnes (schema)
```

---

## 3. TABLE (Table)

**Définition**: Une collection organisée de données, comme une feuille Excel

**Analogie**: Une pièce dans l'immeuble

**Dans ton projet**:
```
- incident (table)
- media_asset (table)
- user (table)
- invoice (table)
... 29 tables au total
```

**Visualisation**:
```
Table: incident
┌──────────┬──────────────┬────────┬────────────┐
│ id       │ clientCompany│ state  │ createdAt  │
├──────────┼──────────────┼────────┼────────────┤
│ abc123   │ Test Inc     │ PENDING│ 2025-11-21 │ ← ROW 1
│ def456   │ Acme Corp    │ ACTIVE │ 2025-11-22 │ ← ROW 2
└──────────┴──────────────┴────────┴────────────┘
  ↑            ↑            ↑          ↑
COLUMN 1    COLUMN 2    COLUMN 3   COLUMN 4
```

---

## 4. COLUMN (Colonne)

**Définition**: Un champ/attribut dans une table (vertical)

**Analogie**: Type de meuble dans une pièce (toutes les lampes, toutes les chaises)

**Propriétés**:
- **Name**: Nom de la colonne (`id`, `clientCompany`)
- **Type**: Type de données (`TEXT`, `INTEGER`, `REAL`)
- **Constraints**: Règles (`NOT NULL`, `PRIMARY KEY`, `UNIQUE`)
- **Default**: Valeur par défaut

**Dans ton projet**:
```typescript
// media_asset table a 17 colonnes:
id: text('id').primaryKey()  // ← COLUMN avec contrainte PRIMARY KEY
incidentId: text('incident_id').notNull()  // ← COLUMN avec contrainte NOT NULL
displayOrder: integer('display_order').notNull().default(0)  // ← COLUMN avec DEFAULT
```

---

## 5. ROW / RECORD (Ligne / Enregistrement)

**Définition**: Une entrée complète dans une table (horizontal)

**Synonymes**: 
- Row (ligne) - terme technique
- Record (enregistrement) - terme métier
- Entry (entrée) - terme général

**Analogie**: Un ensemble complet de meubles dans une pièce

**Exemple**:
```sql
-- 1 ROW dans la table incident
INSERT INTO incident VALUES (
  'abc123',           -- id
  'Test Inc',         -- clientCompany
  'PENDING',          -- state
  1700000000          -- createdAt
);
```

**Dans ton UI**:
- Chaque incident dans la liste = 1 ROW
- Chaque photo uploadée = 1 ROW dans media_asset
- Chaque facture = 1 ROW dans invoice

---

## 6. FIELD / VALUE (Champ / Valeur)

**Définition**: L'intersection d'une ROW et d'une COLUMN

**Analogie**: Un meuble spécifique dans une pièce spécifique

**Exemple**:
```
Table: incident
Row: abc123
Column: clientCompany
FIELD VALUE: "Test Inc"
```

---

## Types de Commandes SQL

### DDL (Data Definition Language) - SCHEMA

**Modifie la STRUCTURE** de la base de données

```sql
-- CREATE = Créer structure
CREATE TABLE users (id TEXT PRIMARY KEY);

-- ALTER = Modifier structure
ALTER TABLE users ADD COLUMN email TEXT;

-- DROP = Supprimer structure
DROP TABLE users;

-- TRUNCATE = Vider table mais garder structure
TRUNCATE TABLE users;
```

**Impact**: Change l'architecture (comme rénover un immeuble)

---

### DML (Data Manipulation Language) - DATA

**Modifie les DONNÉES** dans les tables

```sql
-- INSERT = Ajouter data
INSERT INTO users (id, email) VALUES ('abc', 'test@test.com');

-- UPDATE = Modifier data
UPDATE users SET email = 'new@test.com' WHERE id = 'abc';

-- DELETE = Supprimer data
DELETE FROM users WHERE id = 'abc';

-- SELECT = Lire data
SELECT * FROM users;
```

**Impact**: Change le contenu (comme déplacer des meubles)

---

## Ton "Delete All" en détail

### Code actuel
```typescript
// Dans cleanup/route.ts
case 'delete-all-incidents':
  const incidents = await db.select().from(incident);
  
  for (const inc of incidents) {
    await deleteIncidentCascade(inc.id);
  }
```

**Ce qui se passe**:
```sql
-- Pour CHAQUE incident
DELETE FROM billing_snooze_logs WHERE incident_id = 'abc123';
DELETE FROM invoice WHERE incident_id = 'abc123';
DELETE FROM media_asset WHERE incident_id = 'abc123';
-- ... etc pour toutes les tables liées
DELETE FROM incident WHERE id = 'abc123';
```

**Type**: DML (Data Manipulation Language)

**Supprime**: 
- ✅ Toutes les ROWS (données)
- ✅ Dans TOUTES les tables

**GARDE**:
- ✅ Toutes les TABLES (structure)
- ✅ Toutes les COLUMNS (définitions)
- ✅ Tous les INDEXES
- ✅ Toutes les FOREIGN KEYS
- ✅ Toutes les CONSTRAINTS

---

## Visualisation Avant/Après Delete All

### AVANT Delete All
```
DATABASE: local.db
  └─ SCHEMA (structure intacte)
      ├─ TABLE: incident (29 rows)
      ├─ TABLE: media_asset (150 rows)
      ├─ TABLE: invoice (8 rows)
      └─ TABLE: user (5 rows)
```

### APRÈS Delete All
```
DATABASE: local.db
  └─ SCHEMA (structure intacte) ✅ GARDÉE!
      ├─ TABLE: incident (0 rows) ← Vide mais existe!
      ├─ TABLE: media_asset (0 rows) ← Vide mais existe!
      ├─ TABLE: invoice (0 rows) ← Vide mais existe!
      └─ TABLE: user (5 rows) ← Pas touchée (pas liée à incidents)
```

**Note**: Table `user` PAS supprimée car pas liée aux incidents

---

## Si tu voulais VRAIMENT tout détruire (DANGER!)

### DROP TABLE (Détruire structure)
```sql
-- Détruire complètement une table
DROP TABLE incident;  -- ❌ Table disparaît!

-- Après DROP, si tu fais SELECT:
SELECT * FROM incident;
-- Erreur: "no such table: incident"
```

**Conséquence**: Besoin de recréer le schema
```bash
# Besoin de refaire migrations
npm exec tsx scripts/init-db.ts
```

---

## TRUNCATE vs DELETE

### TRUNCATE (plus rapide)
```sql
-- Vide table instantanément
TRUNCATE TABLE incident;
```
- ✅ Très rapide
- ✅ Garde structure
- ❌ Ne respecte pas triggers
- ❌ Ne respecte pas ON DELETE CASCADE
- ❌ Pas supporté dans SQLite!

### DELETE (ce que tu utilises)
```sql
-- Supprime row par row
DELETE FROM incident;
```
- ✅ Respecte foreign keys
- ✅ Respecte ON DELETE CASCADE
- ✅ Supporte WHERE clause
- ❌ Plus lent (row by row)
- ✅ Supporté partout

**Ton choix est correct!** DELETE respecte les foreign keys

---

## Concepts Avancés

### FOREIGN KEY (Clé étrangère)

**Définition**: Une colonne qui référence une autre table

**Analogie**: Adresse qui pointe vers un autre immeuble

**Exemple**:
```sql
CREATE TABLE media_asset (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL,
  FOREIGN KEY (incident_id) REFERENCES incident(id)
);
```

**Comportement**:
```sql
-- Si tu supprimes incident 'abc123'
DELETE FROM incident WHERE id = 'abc123';

-- Alors CASCADE supprime automatiquement
-- tous les media_asset avec incident_id = 'abc123'
```

**Dans ton code**:
```typescript
// Tu le fais manuellement avec cascade
await db.delete(mediaAsset).where(eq(mediaAsset.incidentId, incidentId));
await db.delete(incident).where(eq(incident.id, incidentId));
```

---

### INDEX (Index)

**Définition**: Structure pour accélérer les recherches

**Analogie**: Table des matières dans un livre

**Exemple**:
```sql
-- Créer index pour recherches rapides
CREATE INDEX idx_media_incident_phase 
ON media_asset(incident_id, phase, deleted_at);
```

**Effet**:
```sql
-- SANS index: Parcourt toutes les rows (lent)
SELECT * FROM media_asset WHERE incident_id = 'abc123';

-- AVEC index: Saute directement aux bonnes rows (rapide!)
```

**Ton schema a 2 indexes sur media_asset**:
- `idx_media_incident_phase` - Recherche par incident + phase
- `idx_media_deleted` - Recherche médias supprimés

---

### CONSTRAINT (Contrainte)

**Définition**: Règle que les données doivent respecter

**Types**:

**PRIMARY KEY**: Identifiant unique
```sql
id TEXT PRIMARY KEY  -- Chaque row doit avoir id unique
```

**NOT NULL**: Valeur obligatoire
```sql
clientCompany TEXT NOT NULL  -- Pas de NULL autorisé
```

**UNIQUE**: Valeur unique dans toute la table
```sql
email TEXT UNIQUE  -- Pas de doublons
```

**DEFAULT**: Valeur par défaut
```sql
displayOrder INTEGER DEFAULT 0  -- Si omis, = 0
```

**CHECK**: Condition custom
```sql
age INTEGER CHECK(age >= 18)  -- Doit être >= 18
```

---

## Glossaire Complet

### Structure (SCHEMA)
- **Database**: Conteneur principal (fichier .db)
- **Schema**: Structure/architecture complète
- **Table**: Collection de données organisées
- **Column**: Attribut/champ (vertical)
- **Index**: Structure pour accélération
- **Constraint**: Règle de validation

### Données (DATA)
- **Row**: Ligne complète (horizontal)
- **Record**: Synonyme de row (terme métier)
- **Entry**: Synonyme de row (terme général)
- **Field**: Intersection row/column
- **Value**: Donnée concrète dans un field

### Opérations (OPERATIONS)
- **DDL**: Data Definition Language (structure)
  - CREATE, ALTER, DROP, TRUNCATE
- **DML**: Data Manipulation Language (données)
  - SELECT, INSERT, UPDATE, DELETE
- **DCL**: Data Control Language (permissions)
  - GRANT, REVOKE
- **TCL**: Transaction Control Language
  - COMMIT, ROLLBACK

### Relations
- **Primary Key**: Identifiant unique d'une row
- **Foreign Key**: Référence vers autre table
- **One-to-Many**: 1 incident → N photos
- **Many-to-Many**: N techs ↔ N incidents (via table pivot)
- **Cascade**: Action automatique (DELETE CASCADE)

---

## Exemples Concrets Ton Projet

### 1. Créer incident (INSERT - DML)
```typescript
await db.insert(incident).values({
  id: 'abc123',
  clientCompany: 'Test Inc',
  state: 'PENDING'
});
```
**Type**: DML (Data)  
**Effet**: Ajoute 1 ROW dans TABLE incident  
**Schema**: Inchangé ✅

### 2. Ajouter colonne displayOrder (ALTER - DDL)
```sql
ALTER TABLE media_asset ADD COLUMN display_order INTEGER DEFAULT 0;
```
**Type**: DDL (Schema)  
**Effet**: Modifie STRUCTURE de TABLE media_asset  
**Data**: Inchangée (mais default 0 appliqué)

### 3. Ton Delete All (DELETE - DML)
```typescript
for (const inc of incidents) {
  await deleteIncidentCascade(inc.id);
}
```
**Type**: DML (Data)  
**Effet**: Supprime toutes les ROWS liées  
**Schema**: Inchangé ✅

### 4. Init DB (CREATE - DDL)
```typescript
// scripts/init-db.ts
await client.execute(sqlFromMigration);
```
**Type**: DDL (Schema)  
**Effet**: Crée TABLES, COLUMNS, INDEXES  
**Data**: Aucune (tables vides après)

---

## Commandes Debug Utiles

### Voir le SCHEMA
```bash
# Liste toutes les TABLES
npm exec tsx -e "import {createClient} from '@libsql/client'; const c = createClient({url:'file:.data/local.db'}); const r = await c.execute('SELECT name FROM sqlite_master WHERE type=\"table\"'); r.rows.forEach(t => console.log(t[0])); c.close();"

# Voir COLUMNS d'une table
npm exec tsx scripts/check-constraints.ts
```

### Compter les DATA (rows)
```bash
# Compter incidents
npm exec tsx -e "import {db} from './lib/db'; import {incident} from './db/schema'; const r = await db.select().from(incident); console.log('Incidents:', r.length); process.exit();"
```

### Backup (avant Delete All!)
```bash
# Backup complet (schema + data)
Copy-Item .data\local.db .data\local.db.backup
```

---

## Résumé: Ton Delete All

**Supprime**:
- ✅ Toutes les ROWS (records/entries) dans tables liées
- ✅ Les DONNÉES de test et production

**GARDE**:
- ✅ Toutes les TABLES (structure)
- ✅ Toutes les COLUMNS (définitions)
- ✅ Tous les INDEXES
- ✅ Toutes les CONSTRAINTS
- ✅ Toutes les FOREIGN KEYS
- ✅ Le SCHEMA complet

**Après Delete All, tu peux immédiatement**:
- ✅ Créer de nouveaux incidents
- ✅ Uploader médias
- ✅ Tout refonctionne (tables existent)

**Tu n'as PAS besoin de**:
- ❌ Refaire migrations
- ❌ Recréer tables
- ❌ Réinitialiser schema

---

## Analogie Finale

**Database = Immeuble d'appartements**

**SCHEMA (Structure)**:
- Nombre d'étages
- Nombre d'appartements par étage
- Taille de chaque pièce
- Plomberie et électricité

**DATA (Contenu)**:
- Locataires dans chaque appartement
- Meubles et objets
- Décoration

**Ton DELETE ALL**:
- Expulse tous les locataires ✅
- Enlève tous les meubles ✅
- Vide tous les appartements ✅
- **GARDE l'immeuble intact** ✅
- Nouveaux locataires peuvent emménager immédiatement ✅

**Pas besoin de reconstruire l'immeuble!**

---

## Questions Fréquentes

### Q: Delete All = Tout casser?
**R**: NON. Juste vider les données. Structure intacte.

### Q: Besoin refaire migrations après?
**R**: NON. Tables existent toujours.

### Q: Peut créer incidents immédiatement après?
**R**: OUI. Tables prêtes à recevoir data.

### Q: Fichier .db supprimé?
**R**: NON. Fichier existe, juste vide.

### Q: Besoin restart serveur après?
**R**: NON. Database juste vide, schema OK.

---

## Conclusion

**Ton "Delete All" est SAFE pour testing!**

**Ce qu'il fait**:
```
DELETE les rows (DML) ✅ Safe
```

**Ce qu'il NE fait PAS**:
```
DROP les tables (DDL) ❌ Dangereux (tu ne fais pas ça)
```

**En résumé**:
- Schema = Architecture (gardée)
- Data = Contenu (supprimé)
- Delete All = Vider le contenu, garder l'architecture

🎓 **DB 101 Complete!**
