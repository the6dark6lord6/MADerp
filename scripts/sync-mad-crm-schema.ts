/**
 * Synchronize mad_crm.db schema with latest version
 * Add KISS refactor columns to media_asset
 */

import { createClient } from '@libsql/client';

const client = createClient({ url: 'file:.data/mad_crm.db' });

async function syncSchema() {
  console.log('🔄 Synchronizing mad_crm.db schema...\n');

  try {
    // Add KISS refactor columns to media_asset
    console.log('📊 Adding KISS refactor columns to media_asset...');
    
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
          console.error(`  ❌ Error adding ${col.name}:`, error.message);
          throw error;
        }
      }
    }

    // Create indexes
    console.log('\n📇 Creating indexes...');
    try {
      await client.execute(`
        CREATE INDEX IF NOT EXISTS idx_media_incident_phase 
        ON media_asset(incident_id, phase, deleted_at)
      `);
      console.log('  ✓ idx_media_incident_phase');
    } catch (error: any) {
      console.log('  ⊘ idx_media_incident_phase already exists');
    }

    try {
      await client.execute(`
        CREATE INDEX IF NOT EXISTS idx_media_deleted 
        ON media_asset(deleted_at)
      `);
      console.log('  ✓ idx_media_deleted');
    } catch (error: any) {
      console.log('  ⊘ idx_media_deleted already exists');
    }

    // Set defaults for existing media records
    console.log('\n📝 Setting defaults for existing media (51 rows)...');
    const updateResult = await client.execute(`
      UPDATE media_asset 
      SET 
        phase = 'arrival',
        label = filename,
        display_order = 0
      WHERE phase IS NULL
    `);
    console.log(`  ✓ Updated ${updateResult.rowsAffected} existing media records`);

    // Add page_metadata table if missing
    console.log('\n📄 Adding page_metadata table...');
    try {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS page_metadata (
          id TEXT PRIMARY KEY NOT NULL,
          route TEXT NOT NULL UNIQUE,
          title TEXT,
          description TEXT,
          role_required TEXT,
          icon TEXT,
          category TEXT,
          display_order INTEGER DEFAULT 0 NOT NULL,
          active INTEGER DEFAULT true NOT NULL,
          metadata TEXT,
          updated_by TEXT,
          createdAt INTEGER DEFAULT (unixepoch()) NOT NULL,
          updatedAt INTEGER DEFAULT (unixepoch()) NOT NULL,
          FOREIGN KEY (updated_by) REFERENCES user(id) ON DELETE SET NULL
        )
      `);
      console.log('  ✓ page_metadata table created');
      
      await client.execute(`
        CREATE UNIQUE INDEX IF NOT EXISTS page_metadata_route_unique 
        ON page_metadata(route)
      `);
      console.log('  ✓ page_metadata index created');
    } catch (error: any) {
      console.log('  ⊘ page_metadata already exists');
    }

    // Verify final state
    console.log('\n✅ Schema synchronization complete!\n');
    console.log('📊 Verifying media_asset columns...');
    
    const cols = await client.execute('PRAGMA table_info(media_asset)');
    console.log(`  Total columns: ${cols.rows.length}`);
    
    const kissColumns = ['deleted_at', 'phase', 'label', 'display_order', 'reviewed_by', 'reviewed_at'];
    const existingKiss = cols.rows.filter(r => kissColumns.includes(r[1] as string));
    console.log(`  KISS columns: ${existingKiss.length}/6`);
    
    if (existingKiss.length === 6) {
      console.log('\n🎉 mad_crm.db schema is now COMPLETE and UP-TO-DATE!');
    } else {
      console.log('\n⚠️  Some KISS columns missing:', kissColumns.filter(k => !existingKiss.map(e => e[1]).includes(k)));
    }

    client.close();
  } catch (error) {
    console.error('\n❌ Error:', error);
    client.close();
    process.exit(1);
  }
}

syncSchema();
