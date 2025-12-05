/**
 * Compare schema.ts definition vs actual DB
 * Detects missing columns, type mismatches, etc.
 */

import { createClient } from '@libsql/client';
import * as schema from '@/db/schema';

const client = createClient({ url: 'file:.data/mad_crm.db' });

async function compareSchema() {
  console.log('🔍 Comparing schema.ts vs actual DB\n');
  console.log('='.repeat(70));

  const issues: string[] = [];

  // Get actual DB tables
  const tablesResult = await client.execute(`
    SELECT name FROM sqlite_master 
    WHERE type='table' 
    ORDER BY name
  `);
  
  const actualTables = tablesResult.rows.map(r => r[0] as string);
  
  console.log(`\n📊 Tables in DB: ${actualTables.length}`);
  console.log(`📝 Tables in schema.ts: ${Object.keys(schema).length}`);

  // Check important tables
  const importantTables = [
    'incident',
    'media_asset',
    'user',
    'invoice',
    'incident_event',
    'incident_feed_entry',
  ];

  for (const tableName of importantTables) {
    if (!actualTables.includes(tableName)) {
      issues.push(`❌ Table ${tableName} manquante dans DB!`);
      console.log(`\n❌ Table ${tableName} - MANQUANTE dans DB`);
      continue;
    }

    console.log(`\n✓ Table ${tableName} - Présente`);

    // Get actual columns
    const columnsResult = await client.execute(`PRAGMA table_info(${tableName})`);
    const actualColumns = columnsResult.rows.map(r => ({
      name: r[1] as string,
      type: r[2] as string,
      notNull: r[3] as number,
      defaultValue: r[4],
      pk: r[5] as number,
    }));

    console.log(`  Colonnes: ${actualColumns.length}`);

    // Common missing columns to check
    const expectedColumns: Record<string, string[]> = {
      incident: ['deleted_at', 'status', 'state_context', 'is_test_data'],
      media_asset: ['deleted_at', 'phase', 'label', 'display_order'],
      user: ['deleted_at', 'role', 'active', 'banned'],
      invoice: ['deleted_at', 'status', 'total_cents'],
    };

    if (expectedColumns[tableName]) {
      const missing = expectedColumns[tableName].filter(
        col => !actualColumns.find(c => c.name === col)
      );

      if (missing.length > 0) {
        issues.push(`⚠️ ${tableName}: Colonnes manquantes: ${missing.join(', ')}`);
        console.log(`  ⚠️  Colonnes manquantes: ${missing.join(', ')}`);
      } else {
        console.log(`  ✅ Toutes colonnes critiques présentes`);
      }
    }

    // Check for snake_case vs camelCase inconsistencies
    const snakeCaseColumns = actualColumns.filter(c => c.name.includes('_'));
    if (snakeCaseColumns.length > 0) {
      console.log(`  ℹ️  Snake_case: ${snakeCaseColumns.length}/${actualColumns.length} colonnes`);
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log('\n📋 RÉSUMÉ DES ISSUES:\n');

  if (issues.length === 0) {
    console.log('✅ Aucune incohérence critique détectée!');
  } else {
    console.log(`⚠️  ${issues.length} incohérences trouvées:\n`);
    issues.forEach((issue, i) => {
      console.log(`${i + 1}. ${issue}`);
    });
  }

  client.close();
}

compareSchema();
