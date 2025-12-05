/**
 * Script pour vérifier le schéma de la table gps_tracking_point
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function checkSchema() {
  console.log('🔍 Vérification du schéma gps_tracking_point table...\n');
  
  // Liste toutes les colonnes
  const pragma = await db.run(sql`PRAGMA table_info(gps_tracking_point)`);
  console.log('📋 Colonnes:');
  
  if (pragma.rows && pragma.rows.length > 0) {
    pragma.rows.forEach((row: any) => {
      console.log(`  - ${row.name} (${row.type})`);
    });
  } else {
    console.log('❌ Table gps_tracking_point n\'existe pas ou est vide');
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
