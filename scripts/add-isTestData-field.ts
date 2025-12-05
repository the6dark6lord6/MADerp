/**
 * Script pour ajouter le champ isTestData à la table incident
 * 
 * SQLite: ALTER TABLE ADD COLUMN avec default
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function addIsTestDataField() {
  console.log('📝 Adding is_test_data column to incident table...\n');
  
  try {
    // Vérifier si la colonne existe déjà
    const pragma = await db.run(sql`PRAGMA table_info(incident)`);
    const columns = pragma.rows?.map((r: any) => r.name) || [];
    
    if (columns.includes('is_test_data')) {
      console.log('✅ Column is_test_data already exists');
      return;
    }
    
    // Ajouter la colonne avec default false
    await db.run(sql`ALTER TABLE incident ADD COLUMN is_test_data INTEGER NOT NULL DEFAULT 0`);
    
    console.log('✅ Column is_test_data added successfully');
    console.log('   Default value: 0 (false)');
    console.log('   All existing incidents now have isTestData = false\n');
    
  } catch (err: any) {
    console.error('❌ Error:', err.message);
    throw err;
  }
}

addIsTestDataField()
  .then(() => {
    console.log('✅ Done');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Failed');
    process.exit(1);
  });
