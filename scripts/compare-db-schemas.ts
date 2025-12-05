/**
 * Compare schemas between local.db and mad_crm.db
 */

import { createClient } from '@libsql/client';
import { resolve } from 'path';

const localDb = createClient({ url: 'file:.data/local.db' });
const madCrmDb = createClient({ url: 'file:.data/mad_crm.db' });

async function compareSchemas() {
  console.log('🔍 Comparaison des schemas DB\n');
  console.log('='.repeat(60));

  // Get tables from both DBs
  const localTables = await localDb.execute(`
    SELECT name FROM sqlite_master 
    WHERE type='table' 
    ORDER BY name
  `);

  const madCrmTables = await madCrmDb.execute(`
    SELECT name FROM sqlite_master 
    WHERE type='table' 
    ORDER BY name
  `);

  const localTableNames = localTables.rows.map(r => r[0] as string);
  const madCrmTableNames = madCrmTables.rows.map(r => r[0] as string);

  console.log('\n📊 Nombre de tables:');
  console.log(`  local.db:    ${localTableNames.length} tables`);
  console.log(`  mad_crm.db:  ${madCrmTableNames.length} tables`);

  // Tables only in local.db
  const onlyInLocal = localTableNames.filter(t => !madCrmTableNames.includes(t));
  if (onlyInLocal.length > 0) {
    console.log('\n⚠️  Tables SEULEMENT dans local.db:');
    onlyInLocal.forEach(t => console.log(`  - ${t}`));
  }

  // Tables only in mad_crm.db
  const onlyInMadCrm = madCrmTableNames.filter(t => !localTableNames.includes(t));
  if (onlyInMadCrm.length > 0) {
    console.log('\n⚠️  Tables SEULEMENT dans mad_crm.db:');
    onlyInMadCrm.forEach(t => console.log(`  - ${t}`));
  }

  // Common tables
  const commonTables = localTableNames.filter(t => madCrmTableNames.includes(t));
  console.log(`\n✓ Tables communes: ${commonTables.length}`);

  // Check if architectures are identical
  if (onlyInLocal.length === 0 && onlyInMadCrm.length === 0) {
    console.log('\n✅ ARCHITECTURE IDENTIQUE (même tables)');
  } else {
    console.log('\n❌ ARCHITECTURES DIFFÉRENTES');
  }

  // For important tables, compare columns
  const importantTables = ['incident', 'media_asset', 'user', 'invoice'];
  
  for (const tableName of importantTables) {
    if (!commonTables.includes(tableName)) {
      console.log(`\n⚠️  Table ${tableName} manquante dans une des DB!`);
      continue;
    }

    const localCols = await localDb.execute(`PRAGMA table_info(${tableName})`);
    const madCrmCols = await madCrmDb.execute(`PRAGMA table_info(${tableName})`);

    const localColNames = localCols.rows.map(r => r[1] as string);
    const madCrmColNames = madCrmCols.rows.map(r => r[1] as string);

    const colDiff = localColNames.filter(c => !madCrmColNames.includes(c)).length +
                    madCrmColNames.filter(c => !localColNames.includes(c)).length;

    if (colDiff > 0) {
      console.log(`\n⚠️  Table ${tableName}: ${colDiff} colonnes différentes`);
      
      const onlyLocal = localColNames.filter(c => !madCrmColNames.includes(c));
      const onlyMadCrm = madCrmColNames.filter(c => !localColNames.includes(c));
      
      if (onlyLocal.length > 0) {
        console.log(`    Seulement dans local.db: ${onlyLocal.join(', ')}`);
      }
      if (onlyMadCrm.length > 0) {
        console.log(`    Seulement dans mad_crm.db: ${onlyMadCrm.join(', ')}`);
      }
    } else {
      console.log(`\n✓ Table ${tableName}: Colonnes identiques (${localColNames.length} colonnes)`);
    }
  }

  // Count data in both DBs
  console.log('\n' + '='.repeat(60));
  console.log('\n📦 Nombre de DONNÉES (rows):');
  
  for (const tableName of importantTables) {
    if (!commonTables.includes(tableName)) continue;
    
    try {
      const localCount = await localDb.execute(`SELECT COUNT(*) as count FROM ${tableName}`);
      const madCrmCount = await madCrmDb.execute(`SELECT COUNT(*) as count FROM ${tableName}`);
      
      const localRows = localCount.rows[0][0];
      const madCrmRows = madCrmCount.rows[0][0];
      
      console.log(`\n  ${tableName}:`);
      console.log(`    local.db:    ${localRows} rows`);
      console.log(`    mad_crm.db:  ${madCrmRows} rows`);
      
      if (localRows !== madCrmRows) {
        console.log(`    ⚠️  DIFFÉRENCE: ${Math.abs(Number(localRows) - Number(madCrmRows))} rows`);
      }
    } catch (error) {
      console.log(`\n  ${tableName}: Erreur lors du count`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n💡 CONCLUSION:');
  
  if (onlyInLocal.length === 0 && onlyInMadCrm.length === 0) {
    console.log('  ✅ Architectures identiques (même tables)');
    
    // Check which one has data
    const madCrmCount = await madCrmDb.execute('SELECT COUNT(*) FROM incident');
    const localCount = await localDb.execute('SELECT COUNT(*) FROM incident');
    
    if (Number(madCrmCount.rows[0][0]) > 0) {
      console.log('  📍 mad_crm.db contient les DONNÉES');
      console.log('  💡 Recommandation: Utiliser mad_crm.db partout');
    } else if (Number(localCount.rows[0][0]) > 0) {
      console.log('  📍 local.db contient les DONNÉES');
      console.log('  💡 Recommandation: Migrer vers mad_crm.db (config actuelle)');
    } else {
      console.log('  📍 Les deux DB sont VIDES');
      console.log('  💡 Recommandation: Utiliser mad_crm.db et supprimer local.db');
    }
  } else {
    console.log('  ❌ Architectures DIFFÉRENTES!');
    console.log('  💡 Recommandation: Synchroniser schemas puis choisir une DB');
  }

  localDb.close();
  madCrmDb.close();
}

compareSchemas();
