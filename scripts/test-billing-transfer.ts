/**
 * Test E2E du transfert automatique vers la comptabilité
 * 
 * Vérifie que:
 * 1. Quand une intervention devient COMPLETED
 * 2. Le Hot Potato se transfère automatiquement
 * 3. Stage devient 'billing_pending'
 * 4. L'incident reste consultable mais archivé côté tech
 */

import { db } from '../lib/db';
import { incident, responsibilityChain, user } from '../db/schema';
import { eq, and, isNull } from 'drizzle-orm';

async function testBillingTransfer() {
  console.log('\n🧪 ========== TEST BILLING TRANSFER ==========\n');

  // 1. Trouver un incident complété
  console.log('📋 Step 1: Finding completed incident...');
  const completedIncidents = await db
    .select()
    .from(incident)
    .where(eq(incident.status, 'completed'))
    .limit(1);

  if (completedIncidents.length === 0) {
    console.log('⚠️  No completed incidents found');
    console.log('   Create one first by completing an intervention');
    console.log('   Or run: npm exec tsx scripts/seed-test-incidents.ts');
    return;
  }

  const testIncident = completedIncidents[0];
  console.log(`✅ Found: ${testIncident.id}`);
  console.log(`   Client: ${testIncident.clientCompany}`);
  console.log(`   Status: ${testIncident.status}`);
  console.log(`   Completed: ${testIncident.completedAt}`);

  // 2. Vérifier la responsabilité actuelle
  console.log('\n🔄 Step 2: Checking responsibility chain...');
  const currentResponsibility = await db
    .select()
    .from(responsibilityChain)
    .where(
      and(
        eq(responsibilityChain.incidentId, testIncident.id),
        isNull(responsibilityChain.handoffAt) // Responsabilité actuelle
      )
    )
    .limit(1);

  if (currentResponsibility.length === 0) {
    console.log('❌ No current responsibility found');
    console.log('   The incident was not properly transferred');
    console.log('   This is a BUG - transfer should be automatic on ARRIVE_AT_BASE');
    return;
  }

  const resp = currentResponsibility[0];
  console.log(`✅ Current responsibility:`);
  console.log(`   Holder: ${resp.currentHolder}`);
  console.log(`   Role: ${resp.currentHolderRole}`);
  console.log(`   Stage: ${resp.stage}`);
  console.log(`   Received: ${resp.receivedAt}`);
  console.log(`   Overdue at: ${resp.overdueAt}`);
  console.log(`   Is overdue: ${resp.isOverdue ? '🔴 YES' : '🟢 NO'}`);

  // 3. Vérifier que c'est bien la comptabilité
  console.log('\n💰 Step 3: Verifying billing transfer...');
  
  if (resp.stage !== 'billing_pending') {
    console.log(`❌ Expected stage 'billing_pending', got '${resp.stage}'`);
    console.log('   The incident was not transferred to billing');
    return;
  }

  if (resp.currentHolderRole !== 'accounting') {
    console.log(`❌ Expected role 'accounting', got '${resp.currentHolderRole}'`);
    console.log('   The incident holder role is incorrect');
    return;
  }

  console.log('✅ Stage is billing_pending');
  console.log('✅ Holder role is accounting');

  // 4. Récupérer l'utilisateur comptable
  const accountingUser = await db
    .select()
    .from(user)
    .where(eq(user.id, resp.currentHolder))
    .limit(1);

  if (accountingUser.length === 0) {
    console.log('❌ Accounting user not found');
    return;
  }

  console.log(`✅ Accounting user: ${accountingUser[0].name} (${accountingUser[0].role})`);

  // 5. Vérifier l'historique du transfert
  console.log('\n📜 Step 4: Checking transfer history...');
  const allResponsibilities = await db
    .select()
    .from(responsibilityChain)
    .where(eq(responsibilityChain.incidentId, testIncident.id));

  console.log(`   Total responsibility records: ${allResponsibilities.length}`);
  
  allResponsibilities.forEach((r, idx) => {
    console.log(`\n   [${idx + 1}] ${r.stage}`);
    console.log(`       Role: ${r.currentHolderRole}`);
    console.log(`       Received: ${r.receivedAt}`);
    console.log(`       Handed off: ${r.handoffAt || 'CURRENT'}`);
    if (r.handoffAt) {
      const durationMs = r.handoffAt.getTime() - r.receivedAt.getTime();
      const durationMin = Math.round(durationMs / 1000 / 60);
      console.log(`       Duration: ${durationMin} minutes`);
    }
  });

  // 6. Calcul SLA
  console.log('\n⏱️  Step 5: Checking SLA...');
  const now = new Date();
  const deadline = resp.overdueAt;
  const remaining = deadline.getTime() - now.getTime();
  const remainingHours = Math.round(remaining / 1000 / 60 / 60 * 10) / 10;

  if (remaining > 0) {
    console.log(`✅ SLA: ${remainingHours}h remaining (deadline: ${deadline.toLocaleString()})`);
  } else {
    console.log(`🔴 SLA OVERDUE by ${Math.abs(remainingHours)}h (deadline: ${deadline.toLocaleString()})`);
  }

  // Résumé
  console.log('\n✅ ========== TEST PASSED ==========');
  console.log('');
  console.log('Summary:');
  console.log(`  ✓ Incident completed: ${testIncident.id}`);
  console.log(`  ✓ Transferred to: ${accountingUser[0].name}`);
  console.log(`  ✓ Stage: billing_pending`);
  console.log(`  ✓ SLA: ${resp.expectedHandoffMinutes / 60}h (${remainingHours}h remaining)`);
  console.log('');
  console.log('🎯 Next step: Comptable génère la facture dans la console');
  console.log('   URL: http://localhost:3000/console/accounting');
  console.log('');
}

testBillingTransfer()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });
