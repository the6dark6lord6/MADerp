import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '@/db/schema';

async function resetIncidents() {
  const url = process.env.DATABASE_URL || 'file:.data/mad_crm.db';
  const client = createClient({ url });
  const db = drizzle(client, { schema });

  console.info('🧹 Suppression des incidents en cours...');
  await db.delete(schema.incident);
  console.info('✓ Tous les incidents et leurs timelines ont été supprimés.');
}

resetIncidents()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Échec de la suppression des incidents:', error);
    process.exit(1);
  });
