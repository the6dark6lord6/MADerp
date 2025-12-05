import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

drizzle(client); // kept for parity; no inserts performed today

/**
 * Intervention types will be curated manually later.
 * This script now only communicates that automatic seeding is disabled.
 */
async function seedInterventionTypes() {
  console.info('ℹ️  Aucun type d\'intervention n\'est seedé automatiquement.');
  console.info('   ➤ Crée les types directement via l\'UI ou un script ciblé quand ils seront prêts.');
}

seedInterventionTypes()
  .then(() => {
    client.close();
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Erreur fatale:', error);
    client.close();
    process.exit(1);
  });
