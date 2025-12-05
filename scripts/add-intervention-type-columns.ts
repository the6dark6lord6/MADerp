import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { join } from 'path';

const dbPath = join(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

async function addColumns() {
  console.info('\n🔧 Adding new columns to intervention_type table...\n');

  try {
    // Add new columns for Hot Potato architecture
    const alterStatements = [
      `ALTER TABLE intervention_type ADD COLUMN assessment_minutes INTEGER NOT NULL DEFAULT 15`,
      `ALTER TABLE intervention_type ADD COLUMN assessment_tolerance_minutes INTEGER NOT NULL DEFAULT 5`,
      `ALTER TABLE intervention_type ADD COLUMN diagnostic_minutes INTEGER NOT NULL DEFAULT 30`,
      `ALTER TABLE intervention_type ADD COLUMN diagnostic_tolerance_minutes INTEGER NOT NULL DEFAULT 10`,
      `ALTER TABLE intervention_type ADD COLUMN repair_minutes INTEGER NOT NULL DEFAULT 45`,
      `ALTER TABLE intervention_type ADD COLUMN repair_tolerance_minutes INTEGER NOT NULL DEFAULT 15`,
    ];

    for (const statement of alterStatements) {
      try {
        await client.execute(statement);
        console.info(`✅ ${statement.split('ADD COLUMN ')[1].split(' ')[0]}`);
      } catch (error: any) {
        if (error.message.includes('duplicate column name')) {
          console.info(`⏭️  Column already exists: ${statement.split('ADD COLUMN ')[1].split(' ')[0]}`);
        } else {
          throw error;
        }
      }
    }

    console.info('\n✅ All columns added successfully!\n');
    
    // Verify
    const result = await client.execute(`PRAGMA table_info(intervention_type)`);
    console.info(`📊 intervention_type now has ${result.rows.length} columns\n`);
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addColumns().catch(console.error);
