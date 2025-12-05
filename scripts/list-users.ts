import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../db/schema';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function listUsers() {
  console.info('👥 Liste des utilisateurs:\n');
  
  const users = await db.query.user.findMany();
  
  users.forEach((user, index) => {
    console.info(`${index + 1}. ${user.name}`);
    console.info(`   Email: ${user.email}`);
    console.info(`   Role: ${user.role}`);
    console.info(`   Active: ${user.active}`);
    console.info('');
  });
  
  console.info(`Total: ${users.length} utilisateur(s)`);
  
  client.close();
}

listUsers().catch(console.error);
