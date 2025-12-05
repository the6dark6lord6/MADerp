/**
 * Test direct de l'API accounting/queue
 * Simule ce que fait le hook
 */

import { db } from '../lib/db';
import { incident, responsibilityChain, user } from '../db/schema';
import { eq, and, isNull } from 'drizzle-orm';

async function testAccountingAPI() {
  console.log('\n🧪 TEST ACCOUNTING API (Simulation)\n');

  // Simuler exactement ce que fait l'API
  const showTestData = true; // DevMode ON

  console.log(`showTestData: ${showTestData}\n`);

  const responsibilities = await db
    .select({
      id: responsibilityChain.id,
      incidentId: responsibilityChain.incidentId,
      stage: responsibilityChain.stage,
      
      incident: {
        id: incident.id,
        clientCompany: incident.clientCompany,
        problemNature: incident.problemNature,
        isTestData: incident.isTestData,
        status: incident.status,
      },
    })
    .from(responsibilityChain)
    .leftJoin(incident, eq(incident.id, responsibilityChain.incidentId))
    .where(
      and(
        eq(responsibilityChain.stage, 'billing_pending'),
        isNull(responsibilityChain.handoffAt),
        showTestData ? undefined : eq(incident.isTestData, false)
      )
    );

  console.log(`📊 Résultats query: ${responsibilities.length}\n`);

  type ResponsibilityResult = (typeof responsibilities)[number];
  const validResponsibilities = responsibilities.filter(
    (resp): resp is ResponsibilityResult & { incident: NonNullable<ResponsibilityResult['incident']> } =>
      !!resp.incident
  );

  validResponsibilities.forEach((resp, idx) => {
    console.log(`${idx + 1}. Responsibility ${resp.id}`);
    console.log(`   Incident: ${resp.incidentId}`);
    console.log(`   Stage: "${resp.stage}" (type: ${typeof resp.stage})`);
    console.log(`   Incident data:`);
    console.log(`     - ID: ${resp.incident.id}`);
    console.log(`     - Compagnie: ${resp.incident.clientCompany}`);
    console.log(`     - Status: ${resp.incident.status}`);
    console.log(`     - isTestData: ${resp.incident.isTestData}\n`);
  });

  // Test filtrage côté client (comme dans BillingQueueClient)
  console.log('🔍 Simulation filtrage côté client:\n');

  const items = validResponsibilities.map(resp => ({
    id: resp.id,
    incidentId: resp.incidentId,
    stage: resp.stage,
    clientCompany: resp.incident.clientCompany,
  }));

  console.log(`Items total: ${items.length}`);

  const billingItems = items.filter(item => item.stage === 'billing_pending');
  console.log(`Items filtrés (stage='billing_pending'): ${billingItems.length}\n`);

  billingItems.forEach(item => {
    console.log(`   ✓ ${item.incidentId} - ${item.clientCompany}`);
    console.log(`     Stage: "${item.stage}"`);
  });

  if (billingItems.length === 0 && items.length > 0) {
    console.log('\n❌ PROBLÈME: Items existent mais filtrage échoue!');
    console.log('Stages trouvés:');
    items.forEach(item => {
      console.log(`   - "${item.stage}" (type: ${typeof item.stage})`);
    });
  }

  console.log('\n✅ Test terminé\n');
}

testAccountingAPI()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
