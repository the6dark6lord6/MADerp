import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { sql } from 'drizzle-orm';
import * as schema from '../db/schema';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function resetDatabase() {
  console.info('🗑️  Suppression complète de la table intervention_type...\n');

  try {
    // Drop la table complètement
    await db.run(sql`DROP TABLE IF EXISTS intervention_type`);
    console.info('✅ Table intervention_type supprimée\n');

    console.info('💡 Exécutez maintenant:');
    console.info('   1. npm run db:push  (recrée la table avec nouveau schéma)');
    console.info('   2. Créez vos types d\'intervention réels (aucun seed auto)\n');

  } catch (error) {
    console.error('❌ Erreur:', error);
    throw error;
  }
}

resetDatabase()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
