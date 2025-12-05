/**
 * Add soft delete columns to tables
 */

import { createClient } from '@libsql/client';

const client = createClient({ url: 'file:.data/mad_crm.db' });

async function addSoftDelete() {
  console.log('🔄 Adding soft delete columns...\n');

  const tables = ['incident', 'user', 'invoice'];

  for (const table of tables) {
    try {
      await client.execute(`ALTER TABLE ${table} ADD COLUMN deleted_at INTEGER`);
      console.log(`✓ Added deleted_at to ${table}`);
    } catch (error: any) {
      if (error.message?.includes('duplicate column')) {
        console.log(`⊘ ${table}.deleted_at already exists`);
      } else {
        throw error;
      }
    }
  }

  console.log('\n✅ Soft delete columns ready!');
  client.close();
}

addSoftDelete();
