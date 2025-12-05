import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../db/schema';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function listInterventionTypes() {
  console.info('🧰 Liste des types d’intervention\n');
  console.info('='.repeat(80));
  console.info();

  try {
    const types = await db.select().from(schema.interventionType);

    if (types.length === 0) {
      console.info('😕 Aucun type d’intervention trouvé.');
      console.info('👉 Créez-les via le super admin ou un script dédié.\n');
      return;
    }

    types.forEach((type, index) => {
      const assessment = type.assessmentMinutes ?? 0;
      const diagnostic = type.diagnosticMinutes ?? 0;
      const repair = type.repairMinutes ?? 0;
      const finalization = type.finalizationMinutes ?? 0;
      const totalMinutes = assessment + diagnostic + repair + finalization;
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      const timeStr = hours > 0 ? `${hours}h${minutes > 0 ? `${minutes}min` : ''}` : `${minutes}min`;

      console.info(`${index + 1}. ${type.name}`);
      console.info(`   ID: ${type.id}`);
      console.info(
        `   🕒 Temps standard: Assessment ${assessment}min + Diagnostic ${diagnostic}min + Réparation ${repair}min + Finalisation ${finalization}min = ${timeStr}`,
      );

      const photos = type.requiredPhotos ?? [];
      console.info(`   📸 Photos requises: ${photos.length}`);
      if (photos.length > 0) {
        photos.forEach((photo) => console.info(`      - ${photo}`));
      }

      console.info(
        `   🔄 Sauvegarde partielle: ${type.allowPartialDeliverableSave ? '✅ OUI' : '❌ NON'}`,
      );
      console.info(`   ⚙️ Statut: ${type.active ? '✅ ACTIF' : '⛔ INACTIF'}`);
      console.info();
    });

    console.info('='.repeat(80));
    console.info(`\n📊 Total: ${types.length} types d’intervention`);

    const computeTotal = (t: (typeof types)[number]) =>
      (t.assessmentMinutes ?? 0) +
      (t.diagnosticMinutes ?? 0) +
      (t.repairMinutes ?? 0) +
      (t.finalizationMinutes ?? 0);

    const quick = types.filter((t) => computeTotal(t) < 60);
    const medium = types.filter((t) => {
      const total = computeTotal(t);
      return total >= 60 && total <= 120;
    });
    const long = types.filter((t) => computeTotal(t) > 120);
    const partial = types.filter((t) => t.allowPartialDeliverableSave);
    const active = types.filter((t) => t.active);

    console.info('\n📈 Statistiques:');
    console.info(`   ⚡ Interventions rapides (< 1h): ${quick.length}`);
    console.info(`   ⏱️  Interventions moyennes (1-2h): ${medium.length}`);
    console.info(`   🕰️ Interventions longues (> 2h): ${long.length}`);
    console.info(`   🔄 Permettant sauvegarde partielle: ${partial.length}`);
    console.info(`   ✅ Actifs: ${active.length}`);
    console.info(`   🚫 Inactifs: ${types.length - active.length}`);
    console.info();
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des types:', error);
    throw error;
  }
}

listInterventionTypes()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
