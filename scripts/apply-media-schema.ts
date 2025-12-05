/**
 * Apply media_asset schema changes
 * Disables foreign keys, applies changes, re-enables
 */

import { createClient } from '@libsql/client';
import { resolve } from 'path';

const dbPath = resolve(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });

console.log('🔄 Applying media_asset schema changes...');
console.log(`📂 Database: ${dbPath}`);

async function apply() {
  try {
    // Disable foreign keys
    console.log('  Disabling foreign keys...');
    await client.execute('PRAGMA foreign_keys = OFF');

    // Add columns (ignore errors if already exist)
    const columns = [
      { name: 'deleted_at', def: 'INTEGER' },
      { name: 'phase', def: 'TEXT' },
      { name: 'label', def: 'TEXT' },
      { name: 'display_order', def: 'INTEGER NOT NULL DEFAULT 0' },
      { name: 'reviewed_by', def: 'TEXT' },
      { name: 'reviewed_at', def: 'INTEGER' },
    ];

    for (const col of columns) {
      try {
        await client.execute(`ALTER TABLE media_asset ADD COLUMN ${col.name} ${col.def}`);
        console.log(`  ✓ Added ${col.name}`);
      } catch (error: any) {
        if (error.message?.includes('duplicate column')) {
          console.log(`  ⊘ ${col.name} already exists`);
        } else {
          throw error;
        }
      }
    }

    // Create indexes
    console.log('  Creating indexes...');
    await client.execute('CREATE INDEX IF NOT EXISTS idx_media_incident_phase ON media_asset(incident_id, phase, deleted_at)');
    await client.execute('CREATE INDEX IF NOT EXISTS idx_media_deleted ON media_asset(deleted_at)');
    console.log('  ✓ Indexes created');

    // Set defaults for existing records
    console.log('  Setting defaults for existing records...');
    const result = await client.execute(`
      UPDATE media_asset 
      SET 
        phase = 'arrival',
        label = filename,
        display_order = 0
      WHERE phase IS NULL
    `);
    console.log(`  ✓ Updated ${result.rowsAffected} existing records`);

    // Re-enable foreign keys
    console.log('  Re-enabling foreign keys...');
    await client.execute('PRAGMA foreign_keys = ON');

    // Verify
    console.log('\n✅ Schema updated successfully!');
    console.log('\n📊 media_asset columns:');
    const tableInfo = await client.execute('PRAGMA table_info(media_asset)');
    tableInfo.rows.forEach((col: any) => {
      console.log(`  - ${col[1]} (${col[2]})`); // name, type
    });

    client.close();
  } catch (error) {
    console.error('❌ Error applying schema:', error);
    client.close();
    process.exit(1);
  }
}

apply();
