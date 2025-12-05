/**
 * Script pour renommer TOUTES les colonnes created_at/updated_at dans TOUTES les tables
 * 
 * PROBLÈME RÉSOLU (2025-11-20):
 * - DB SQLite avait les colonnes en snake_case: created_at, updated_at
 * - Schema TypeScript utilisait camelCase: createdAt, updatedAt
 * - Drizzle générait des requêtes SQL avec camelCase → Erreur "no such column"
 * 
 * SOLUTION:
 * - Ajouter les colonnes camelCase dans SQLite
 * - Copier les données depuis snake_case vers camelCase
 * - Garder les deux colonnes (pour compatibilité)
 * 
 * POURQUOI PAS RENOMMER?
 * - SQLite ne supporte pas ALTER COLUMN RENAME facilement
 * - La migration Drizzle échouait (tentait d'utiliser la colonne avant de la créer)
 * - Plus sûr d'ajouter + copier que de renommer
 * 
 * TABLES AFFECTÉES:
 * - invoice
 * - billing_snooze_log
 * - quickbooks_mapping
 * - incident_proposal
 * - (toute autre table avec created_at/updated_at)
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function getAllTables() {
  const result = await db.run(sql`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`);
  return result.rows?.map((r: any) => r.name) || [];
}

async function getTableColumns(table: string) {
  const pragma = await db.run(sql.raw(`PRAGMA table_info(${table})`));
  return pragma.rows?.map((r: any) => r.name) || [];
}

async function fixTimestamps() {
  console.log('🔧 Fixing timestamp columns in ALL tables...\n');
  
  const tables = await getAllTables();
  console.log(`📊 Found ${tables.length} tables\n`);
  
  for (const table of tables) {
    try {
      const columns = await getTableColumns(table);
      
      let needsFix = false;
      
      if (columns.includes('created_at') && !columns.includes('createdAt')) {
        needsFix = true;
        console.log(`${table}: + createdAt`);
        await db.run(sql.raw(`ALTER TABLE ${table} ADD COLUMN createdAt INTEGER`));
        await db.run(sql.raw(`UPDATE ${table} SET createdAt = created_at`));
      }
      
      if (columns.includes('updated_at') && !columns.includes('updatedAt')) {
        needsFix = true;
        console.log(`${table}: + updatedAt`);
        await db.run(sql.raw(`ALTER TABLE ${table} ADD COLUMN updatedAt INTEGER`));
        await db.run(sql.raw(`UPDATE ${table} SET updatedAt = updated_at`));
      }
      
      if (!needsFix) {
        // console.log(`${table}: ✅ OK`);
      }
    } catch (err: any) {
      console.error(`${table}: ❌ ${err.message}`);
    }
  }
  
  console.log('\n✅ All tables processed');
}

fixTimestamps()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
