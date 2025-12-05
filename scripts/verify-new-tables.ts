import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { sql } from 'drizzle-orm';
import { join } from 'path';

const dbPath = join(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

console.info('🔍 Verifying new database tables...\n');

const tables = [
  'problem_diagnosis_repair_cycle',
  'responsibility_chain',
  'fault_determination',
  'missing_equipment_request'
];

async function verifyTables() {
  let allExist = true;

  for (const table of tables) {
    try {
      const result = await db.run(
        sql`SELECT name FROM sqlite_master WHERE type='table' AND name=${table}`
      );
      
      console.info(`✅ ${table}`);
      
      // Get column count
      const columns = await db.run(sql`PRAGMA table_info(${sql.raw(table)})`);
      console.info(`   └─ ${columns.rows.length} columns`);
    } catch (error) {
      console.info(`❌ ${table} - NOT FOUND`);
      allExist = false;
    }
  }

  console.info();

  if (allExist) {
    console.info('✅ All 4 new tables exist in the database!');
    
    // Show total table count
    const allTables = await db.run(
      sql`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`
    );
    
    console.info(`\n📊 Total tables in database: ${allTables.rows.length}`);
    console.info('\nAll tables:');
    allTables.rows.forEach((t: any) => {
      console.info(`  - ${t.name}`);
    });
  } else {
    console.info('❌ Some tables are missing. Run: npm run db:push');
    process.exit(1);
  }
}

verifyTables().catch(console.error);
