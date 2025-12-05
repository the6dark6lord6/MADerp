/**
 * Migration Script: Add soft delete columns to media_asset
 * 
 * Adds: deleted_at, phase, label, display_order, reviewed_by, reviewed_at
 * Safe for existing data
 */

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { sql } from 'drizzle-orm';
import { resolve } from 'path';

const dbPath = resolve(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

async function addColumnIfNotExists(columnName: string, columnDef: string) {
  try {
    await db.run(sql.raw(`ALTER TABLE media_asset ADD COLUMN ${columnName} ${columnDef}`));
    console.log(`  ✓ Added ${columnName}`);
  } catch (error: any) {
    if (error.message?.includes('duplicate column')) {
      console.log(`  ⊘ ${columnName} already exists, skipping`);
    } else {
      throw error;
    }
  }
}

async function migrate() {
  console.log('🔄 Starting media_asset soft delete migration...');

  try {
    // Add columns one by one with proper defaults
    await addColumnIfNotExists('deleted_at', 'INTEGER');
    await addColumnIfNotExists('phase', 'TEXT');
    await addColumnIfNotExists('label', 'TEXT');
    await addColumnIfNotExists('display_order', 'INTEGER NOT NULL DEFAULT 0');
    await addColumnIfNotExists('reviewed_by', 'TEXT');
    await addColumnIfNotExists('reviewed_at', 'INTEGER');

    // Create indexes
    console.log('  Creating idx_media_incident_phase...');
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_media_incident_phase ON media_asset(incident_id, phase, deleted_at)`);

    console.log('  Creating idx_media_deleted...');
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_media_deleted ON media_asset(deleted_at)`);

    // Set default values for existing records
    console.log('  Setting default values for existing records...');
    await db.run(sql`
      UPDATE media_asset 
      SET 
        phase = 'arrival',
        label = filename,
        display_order = 0
      WHERE phase IS NULL
    `);

    console.log('✅ Migration completed successfully!');
    console.log('📊 Verify with: SELECT * FROM media_asset LIMIT 5;');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrate();
