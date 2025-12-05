/**
 * Script pour vérifier le schéma de la table user
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function checkSchema() {
  console.log('🔍 Vérification du schéma user table...\n');
  
  try {
    // Check avec createdAt (camelCase)
    const testCamel = await db.run(sql`SELECT createdAt FROM user LIMIT 1`);
    console.log('✅ Column createdAt (camelCase) existe');
  } catch (e: any) {
    console.log(`❌ Column createdAt (camelCase) n'existe pas: ${e.message}`);
  }
  
  try {
    // Check avec created_at (snake_case)
    const testSnake = await db.run(sql`SELECT created_at FROM user LIMIT 1`);
    console.log('✅ Column created_at (snake_case) existe');
  } catch (e: any) {
    console.log(`❌ Column created_at (snake_case) n'existe pas: ${e.message}`);
  }
  
  // Liste toutes les colonnes
  const pragma = await db.run(sql`PRAGMA table_info(user)`);
  console.log('\n📋 Colonnes de la table user:');
  console.log(pragma);
}

checkSchema()
  .then(() => {
    console.log('\n✅ Done');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
