/**
 * Backup schema structure of mad_crm.db
 */

import { createClient } from '@libsql/client';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

const client = createClient({ url: 'file:.data/mad_crm.db' });

async function backupSchema() {
  console.log('📦 Backup schema structure...');
  
  const result = await client.execute(`
    SELECT sql FROM sqlite_master 
    WHERE sql IS NOT NULL 
    ORDER BY type DESC, name
  `);
  
  let schema = '-- mad_crm.db Schema Backup\n';
  schema += `-- Date: ${new Date().toISOString()}\n`;
  schema += '-- Structure only (no data)\n\n';
  
  result.rows.forEach(row => {
    schema += row[0] + ';\n\n';
  });
  
  const backupPath = resolve(process.cwd(), '.data', 'mad_crm-schema-backup.sql');
  writeFileSync(backupPath, schema, 'utf-8');
  
  console.log(`✓ Schema backed up to: ${backupPath}`);
  console.log(`  Tables: ${result.rows.length}`);
  
  client.close();
}

backupSchema();
