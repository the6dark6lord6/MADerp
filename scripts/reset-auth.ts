import { config } from 'dotenv';

config({
  path: '.env.local',
});
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../db/schema';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/dev.db',
});

const db = drizzle(client, { schema });

async function resetAuth() {
  console.info('🧹 Clearing auth tables (session, account, verification, user)...');

  await client.execute('PRAGMA foreign_keys = OFF');

  await db.delete(schema.session);
  await db.delete(schema.account);
  await db.delete(schema.verification);
  await db.delete(schema.user);

  await client.execute('PRAGMA foreign_keys = ON');

  console.info('✅ Auth data truncated. The database now contains 0 users.');

  client.close();
}

resetAuth().catch((error) => {
  console.error('❌ Failed to reset auth data:', error);
  process.exit(1);
});
