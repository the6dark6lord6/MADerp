/**
 * Script pour vérifier les responsibility chains
 */

import { db } from '../lib/db';
import { incident, responsibilityChain } from '../db/schema';
import { eq } from 'drizzle-orm';

async function checkResponsibilities() {
  console.log('🔍 Vérification des responsibility chains...\n');
  
  const chains = await db.select().from(responsibilityChain).limit(20);
  
  console.log(`📊 Total chains: ${chains.length}\n`);
  
  if (chains.length === 0) {
    console.log('❌ Aucune responsibility chain trouvée');
    console.log('💡 Il faut créer des chains pour les incidents complétés\n');
    return;
  }
  
  chains.forEach((chain, idx) => {
    console.log(`${idx + 1}. Chain ${chain.id}`);
    console.log(`   Incident: ${chain.incidentId}`);
    console.log(`   Stage: ${chain.stage}`);
    console.log(`   Current Holder: ${chain.currentHolder}`);
    console.log(`   Is Overdue: ${chain.isOverdue}`);
    console.log('');
  });
  
  // Check completed incident
  const completedIncident = await db
    .select()
    .from(incident)
    .where(eq(incident.status, 'completed'))
    .limit(1);
  
  if (completedIncident.length > 0) {
    console.log('\n🎯 Incident complété trouvé:');
    console.log(`   ID: ${completedIncident[0].id}`);
    console.log(`   Status: ${completedIncident[0].status}`);
    
    // Check si a une chain
    const chain = await db
      .select()
      .from(responsibilityChain)
      .where(eq(responsibilityChain.incidentId, completedIncident[0].id))
      .limit(1);
    
    if (chain.length === 0) {
      console.log('   ❌ PAS de responsibility chain pour cet incident!');
      console.log('   💡 Il faut créer une chain billing_pending pour cet incident');
    } else {
      console.log(`   ✅ Chain trouvée: stage=${chain[0].stage}`);
    }
  }
}

checkResponsibilities()
  .then(() => {
    console.log('\n✅ Done');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
