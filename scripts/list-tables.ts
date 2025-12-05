import { createClient } from '@libsql/client';
import { resolve } from 'path';

const dbPath = resolve(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });

async function listTables() {
  const result = await client.execute(`
    SELECT name FROM sqlite_master 
    WHERE type='table' 
    ORDER BY name
  `);
  
  console.log('📊 Tables in database:');
  result.rows.forEach((row) => {
    console.log(`  - ${row[0]}`);
  });
  
  client.close();
}

listTables();
