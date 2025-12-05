/**
 * Debug: Pourquoi incident n'apparaît pas dans billing queue?
 */

import { db } from '../lib/db';
import { incident, responsibilityChain } from '../db/schema';
import { eq, and, isNull } from 'drizzle-orm';

async function debugBillingQueue() {
  console.log('\n🔍 DEBUG BILLING QUEUE\n');

  // 1. Tous les incidents completed
  console.log('1️⃣ Incidents completed:');
  const completedIncidents = await db
    .select()
    .from(incident)
    .where(eq(incident.status, 'completed'));

  console.log(`   Total: ${completedIncidents.length}\n`);
  completedIncidents.forEach(inc => {
    console.log(`   - ${inc.id}`);
    console.log(`     Compagnie: ${inc.clientCompany}`);
    console.log(`     isTestData: ${inc.isTestData}`);
    console.log(`     completedAt: ${inc.completedAt}\n`);
  });

  // 2. Responsibility chains billing_pending
  console.log('2️⃣ Responsibility chains billing_pending:');
  const billingChains = await db
    .select()
    .from(responsibilityChain)
    .where(
      and(
        eq(responsibilityChain.stage, 'billing_pending'),
        isNull(responsibilityChain.handoffAt)
      )
    );

  console.log(`   Total: ${billingChains.length}\n`);
  billingChains.forEach(chain => {
    console.log(`   - Chain ${chain.id}`);
    console.log(`     Incident: ${chain.incidentId}`);
    console.log(`     Holder: ${chain.currentHolder}`);
    console.log(`     Role: ${chain.currentHolderRole}`);
    console.log(`     Stage: ${chain.stage}`);
    console.log(`     Received: ${chain.receivedAt}`);
    console.log(`     Overdue: ${chain.isOverdue}\n`);
  });

  // 3. Join pour voir le problème
  console.log('3️⃣ Join incident + responsibility (comme API):');
  const joined = await db
    .select({
      incidentId: incident.id,
      clientCompany: incident.clientCompany,
      status: incident.status,
      isTestData: incident.isTestData,
      stage: responsibilityChain.stage,
      holder: responsibilityChain.currentHolder,
      handoffAt: responsibilityChain.handoffAt,
    })
    .from(responsibilityChain)
    .leftJoin(incident, eq(incident.id, responsibilityChain.incidentId))
    .where(
      and(
        eq(responsibilityChain.stage, 'billing_pending'),
        isNull(responsibilityChain.handoffAt)
      )
    );

  console.log(`   Total joints: ${joined.length}\n`);
  joined.forEach(j => {
    console.log(`   - Incident: ${j.incidentId}`);
    console.log(`     Compagnie: ${j.clientCompany}`);
    console.log(`     Status: ${j.status}`);
    console.log(`     isTestData: ${j.isTestData}`);
    console.log(`     Stage: ${j.stage}`);
    console.log(`     HandoffAt: ${j.handoffAt || 'NULL (actif)'}\n`);
  });

  // 4. Simuler filtre showTestData=false
  console.log('4️⃣ Avec filtre showTestData=false (comme si DevMode OFF):');
  const filteredFalse = await db
    .select({
      incidentId: incident.id,
      clientCompany: incident.clientCompany,
      isTestData: incident.isTestData,
    })
    .from(responsibilityChain)
    .leftJoin(incident, eq(incident.id, responsibilityChain.incidentId))
    .where(
      and(
        eq(responsibilityChain.stage, 'billing_pending'),
        isNull(responsibilityChain.handoffAt),
        eq(incident.isTestData, false) // Filtre test data
      )
    );

  console.log(`   Résultats: ${filteredFalse.length}\n`);
  filteredFalse.forEach(f => {
    console.log(`   ✓ ${f.incidentId} - ${f.clientCompany} (isTestData=${f.isTestData})`);
  });

  // 5. Simuler filtre showTestData=true
  console.log('\n5️⃣ Avec filtre showTestData=true (DevMode ON):');
  const filteredTrue = await db
    .select({
      incidentId: incident.id,
      clientCompany: incident.clientCompany,
      isTestData: incident.isTestData,
    })
    .from(responsibilityChain)
    .leftJoin(incident, eq(incident.id, responsibilityChain.incidentId))
    .where(
      and(
        eq(responsibilityChain.stage, 'billing_pending'),
        isNull(responsibilityChain.handoffAt)
        // Pas de filtre isTestData
      )
    );

  console.log(`   Résultats: ${filteredTrue.length}\n`);
  filteredTrue.forEach(f => {
    console.log(`   ✓ ${f.incidentId} - ${f.clientCompany} (isTestData=${f.isTestData})`);
  });

  console.log('\n✅ Debug terminé\n');
}

debugBillingQueue()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
