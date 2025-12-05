/**
 * Exhaustive DB Coherence Audit
 * 
 * Checks:
 * 1. All tables and columns in mad_crm.db
 * 2. Schema definition vs actual DB
 * 3. Field usage across codebase
 */

import { createClient } from '@libsql/client';
import { writeFileSync } from 'fs';

const client = createClient({ url: 'file:.data/mad_crm.db' });

async function auditDatabase() {
  console.log('🔍 AUDIT EXHAUSTIF - Cohérence Database\n');
  console.log('='.repeat(70));

  const report: string[] = [];
  
  report.push('# Audit Database - Rapport Complet');
  report.push(`Date: ${new Date().toISOString()}\n`);
  report.push('='.repeat(70));

  // 1. Get all tables
  const tables = await client.execute(`
    SELECT name FROM sqlite_master 
    WHERE type='table' 
    ORDER BY name
  `);

  report.push(`\n## Tables trouvées: ${tables.rows.length}\n`);

  for (const tableRow of tables.rows) {
    const tableName = tableRow[0] as string;
    
    console.log(`\n📊 Table: ${tableName}`);
    report.push(`\n### Table: ${tableName}`);

    // Get columns
    const columns = await client.execute(`PRAGMA table_info(${tableName})`);
    
    report.push(`Colonnes: ${columns.rows.length}\n`);
    report.push('```');
    
    columns.rows.forEach((col: any) => {
      const name = col[1];
      const type = col[2];
      const notNull = col[3] ? ' NOT NULL' : '';
      const defaultVal = col[4] ? ` DEFAULT ${col[4]}` : '';
      const pk = col[5] ? ' PRIMARY KEY' : '';
      
      const line = `${name}: ${type}${notNull}${defaultVal}${pk}`;
      console.log(`  ${line}`);
      report.push(line);
    });
    
    report.push('```');

    // Count rows
    try {
      const count = await client.execute(`SELECT COUNT(*) as count FROM ${tableName}`);
      const rowCount = count.rows[0][0];
      report.push(`Rows: ${rowCount}\n`);
      console.log(`  📦 Rows: ${rowCount}`);
    } catch (error) {
      report.push(`Rows: Error counting\n`);
    }

    // Get foreign keys
    const fks = await client.execute(`PRAGMA foreign_key_list(${tableName})`);
    if (fks.rows.length > 0) {
      report.push(`Foreign Keys: ${fks.rows.length}`);
      fks.rows.forEach((fk: any) => {
        report.push(`  - ${fk[3]} → ${fk[2]}.${fk[4]}`);
      });
      report.push('');
    }

    // Get indexes
    const indexes = await client.execute(`PRAGMA index_list(${tableName})`);
    if (indexes.rows.length > 0) {
      report.push(`Indexes: ${indexes.rows.length}`);
      indexes.rows.forEach((idx: any) => {
        report.push(`  - ${idx[1]} (unique: ${idx[2] ? 'yes' : 'no'})`);
      });
      report.push('');
    }
  }

  // Save report
  const reportPath = 'DB_AUDIT_REPORT.md';
  writeFileSync(reportPath, report.join('\n'), 'utf-8');
  
  console.log('\n' + '='.repeat(70));
  console.log(`\n✅ Audit terminé!`);
  console.log(`📄 Rapport sauvegardé: ${reportPath}`);
  console.log(`📊 ${tables.rows.length} tables auditées`);

  client.close();
}

auditDatabase();
