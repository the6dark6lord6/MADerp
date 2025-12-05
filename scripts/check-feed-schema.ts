/**
 * Script pour vérifier le schéma de la table incident_feed_entry
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function checkSchema() {
  console.log('🔍 Vérification du schéma incident_feed_entry table...\n');
  
  // Liste toutes les colonnes
  const pragma = await db.run(sql`PRAGMA table_info(incident_feed_entry)`);
  console.log('📋 Colonnes:');
  
  if (pragma.rows && pragma.rows.length > 0) {
    pragma.rows.forEach((row: any) => {
      console.log(`  - ${row.name} (${row.type})`);
    });
  } else {
    console.log('❌ Table incident_feed_entry n\'existe pas ou est vide');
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
