/**
 * Initialize database with all migrations
 */

import { createClient } from '@libsql/client';
import { resolve } from 'path';
import { readFileSync, readdirSync } from 'fs';

const dbPath = resolve(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const migrationsDir = resolve(process.cwd(), 'drizzle');

async function applyMigrations() {
  console.log('🔄 Initializing database...');
  console.log(`📂 Database: ${dbPath}`);
  console.log(`📁 Migrations: ${migrationsDir}`);
  
  try {
    // Get all SQL files in order
    const files = readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();
    
    console.log(`\n📋 Found ${files.length} migration files`);
    
    for (const file of files) {
      console.log(`\n⚙️  Applying ${file}...`);
      const sqlPath = resolve(migrationsDir, file);
      const sql = readFileSync(sqlPath, 'utf-8');
      
      // Split on statement-breakpoint comments
      const statements = sql
        .split('--> statement-breakpoint')
        .map(s => s.trim())
        .filter(s => s.length > 0);
      
      console.log(`   ${statements.length} statements`);
      
      for (let i = 0; i < statements.length; i++) {
        try {
          await client.execute(statements[i]);
        } catch (error: any) {
          // Ignore "already exists" and "duplicate" errors
          if (
            error.message?.includes('already exists') ||
            error.message?.includes('duplicate column') ||
            error.message?.includes('duplicate')
          ) {
            console.log(`   ⊘ Statement ${i+1}: already exists, skipping`);
          } else {
            console.error(`   ❌ Error in statement ${i+1}:`, error.message);
            throw error;
          }
        }
      }
      
      console.log(`   ✓ ${file} applied`);
    }
    
    console.log('\n✅ Database initialized successfully!');
    console.log('\n📊 Verifying tables...');
    
    const tables = await client.execute(`
      SELECT name FROM sqlite_master 
      WHERE type='table' 
      ORDER BY name
    `);
    
    console.log(`\n✓ ${tables.rows.length} tables created:`);
    tables.rows.forEach(row => console.log(`  - ${row[0]}`));
    
    client.close();
  } catch (error) {
    console.error('\n❌ Error initializing database:', error);
    client.close();
    process.exit(1);
  }
}

applyMigrations();
