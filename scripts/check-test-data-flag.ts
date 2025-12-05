/**
 * Vérifier le flag isTestData des incidents
 */

import { db } from '../lib/db';
import { incident } from '../db/schema';

async function checkTestDataFlag() {
  console.log('\n🔍 Vérification flag isTestData...\n');

  const incidents = await db.select().from(incident);

  console.log(`📊 Total incidents: ${incidents.length}\n`);

  incidents.forEach((inc, idx) => {
    console.log(`${idx + 1}. ${inc.id}`);
    console.log(`   Compagnie: ${inc.clientCompany}`);
    console.log(`   Status: ${inc.status}`);
    console.log(`   isTestData: ${inc.isTestData}`);
    console.log(`   Created: ${inc.createdAt}\n`);
  });

  const testDataCount = incidents.filter(i => i.isTestData).length;
  const realDataCount = incidents.filter(i => !i.isTestData).length;

  console.log('📈 Résumé:');
  console.log(`   Test data: ${testDataCount}`);
  console.log(`   Real data: ${realDataCount}`);
  console.log('');
}

checkTestDataFlag()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
