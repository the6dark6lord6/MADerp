/**
 * Script pour renommer les colonnes created_at/updated_at en createdAt/updatedAt
 * SQLite ne supporte pas ALTER COLUMN RENAME directement
 * On doit créer de nouvelles colonnes, copier les données, puis supprimer les anciennes
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

const tables = [
  'invoice',
  'billing_snooze_log',
  'quickbooks_mapping',
];

async function fixTimestamps() {
  console.log('🔧 Fixing timestamp columns...\n');
  
  for (const table of tables) {
    console.log(`📋 Processing table: ${table}`);
    
    try {
      // Check si la table existe
      const checkTable = await db.run(sql.raw(`SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`));
      if (!checkTable.rows || checkTable.rows.length === 0) {
        console.log(`  ⚠️  Table ${table} n'existe pas encore - skip\n`);
        continue;
      }
      
      // Check si created_at existe
      const pragma = await db.run(sql.raw(`PRAGMA table_info(${table})`));
      const columns = pragma.rows?.map((r: any) => r.name) || [];
      
      if (!columns.includes('created_at')) {
        console.log(`  ✅ Column created_at n'existe pas - already fixed or not created\n`);
        continue;
      }
      
      console.log(`  🔄 Renaming created_at → createdAt`);
      
      // SQLite workaround: on ne peut pas vraiment renommer,
      // mais on peut créer une nouvelle colonne et copier les données
      await db.run(sql.raw(`
        ALTER TABLE ${table} ADD COLUMN createdAt INTEGER;
      `));
      
      await db.run(sql.raw(`
        UPDATE ${table} SET createdAt = created_at;
      `));
      
      // Pareil pour updated_at si existe
      if (columns.includes('updated_at')) {
        console.log(`  🔄 Renaming updated_at → updatedAt`);
        
        await db.run(sql.raw(`
          ALTER TABLE ${table} ADD COLUMN updatedAt INTEGER;
        `));
        
        await db.run(sql.raw(`
          UPDATE ${table} SET updatedAt = updated_at;
        `));
      }
      
      console.log(`  ✅ Table ${table} fixed!\n`);
    } catch (err: any) {
      console.error(`  ❌ Error on table ${table}:`, err.message);
      console.log('');
    }
  }
  
  console.log('\n⚠️  NOTE: Les anciennes colonnes created_at/updated_at existent toujours');
  console.log('  mais ne sont plus utilisées. On peut les supprimer manuellement plus tard.');
  console.log('\n✅ Done');
}

fixTimestamps()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
