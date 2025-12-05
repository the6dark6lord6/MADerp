import { createClient } from '@libsql/client';
import { resolve } from 'path';

const dbPath = resolve(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });

async function checkTable() {
  try {
    // Check if media_asset table exists
    const tables = await client.execute(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='media_asset'
    `);
    
    if (tables.rows.length === 0) {
      console.log('❌ Table media_asset does NOT exist');
      console.log('\n📋 All tables:');
      const allTables = await client.execute(`
        SELECT name FROM sqlite_master 
        WHERE type='table' 
        ORDER BY name
      `);
      allTables.rows.forEach(row => console.log(`  - ${row[0]}`));
      
      console.log('\n💡 Solution: Need to apply initial schema');
      console.log('   Run: npm exec drizzle-kit push');
    } else {
      console.log('✅ Table media_asset EXISTS');
      
      // Check columns
      const columns = await client.execute('PRAGMA table_info(media_asset)');
      console.log('\n📊 Columns:');
      columns.rows.forEach((col: any) => {
        console.log(`  - ${col[1]} (${col[2]}${col[3] ? ' NOT NULL' : ''})`);
      });
    }
    
    client.close();
  } catch (error) {
    console.error('Error:', error);
    client.close();
    process.exit(1);
  }
}

checkTable();
