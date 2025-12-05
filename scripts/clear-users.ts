import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../db/schema';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function clearUsers() {
  console.info('🗑️  Suppression de tous les utilisateurs...');
  
  // Delete all accounts first (foreign key constraint)
  await db.delete(schema.account);
  console.info('✓ Comptes supprimés');
  
  // Delete all sessions
  await db.delete(schema.session);
  console.info('✓ Sessions supprimées');
  
  // Delete all users
  await db.delete(schema.user);
  console.info('✓ Utilisateurs supprimés');
  
  console.info('\n✅ Base de données nettoyée!');
  console.info('Vous pouvez maintenant créer un nouveau compte.');
  
  client.close();
}

clearUsers().catch(console.error);
