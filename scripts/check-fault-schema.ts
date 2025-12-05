/**
 * Script pour vérifier le schéma de la table fault_determination
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function checkSchema() {
  console.log('🔍 Vérification du schéma fault_determination table...\n');
  
  // Liste toutes les colonnes
  const pragma = await db.run(sql`PRAGMA table_info(fault_determination)`);
  console.log('📋 Colonnes:');
  
  if (pragma.rows && pragma.rows.length > 0) {
    pragma.rows.forEach((row: any) => {
      console.log(`  - ${row.name} (${row.type})`);
    });
  } else {
    console.log('❌ Table fault_determination n\'existe pas ou est vide');
  }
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
