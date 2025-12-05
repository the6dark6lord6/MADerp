import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../db/schema';
import { sql } from 'drizzle-orm';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function clearInterventionTypes() {
  console.info('🗑️  Suppression de tous les types d\'intervention...\n');

  try {
    await db.delete(schema.interventionType);
    console.info('✅ Tous les types d\'intervention ont été supprimés.\n');
  } catch (error) {
    console.error('❌ Erreur lors de la suppression:', error);
    throw error;
  }
}

clearInterventionTypes()
  .then(() => {
    console.info('💡 Ajoutez ensuite vos vrais types d\'intervention (seed automatique désactivé).');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
