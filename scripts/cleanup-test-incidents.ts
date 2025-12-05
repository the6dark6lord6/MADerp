/**
 * Script pour nettoyer TOUS les incidents de test
 * 
 * Supprime tous les incidents avec isTestData = true
 * Les responsibility chains et GPS points sont supprimés automatiquement (CASCADE)
 * 
 * USAGE:
 * npm exec tsx scripts/cleanup-test-incidents.ts
 */

import { db } from '../lib/db';
import { incident } from '../db/schema';
import { eq } from 'drizzle-orm';

async function cleanupTestIncidents() {
  console.log('🧹 Cleaning up test incidents...\n');
  
  // Compter d'abord
  const testIncidents = await db
    .select()
    .from(incident)
    .where(eq(incident.isTestData, true));
  
  const count = testIncidents.length;
  
  if (count === 0) {
    console.log('✅ No test incidents to clean up');
    return;
  }
  
  console.log(`📊 Found ${count} test incidents\n`);
  
  // Afficher la liste
  testIncidents.forEach((inc, idx) => {
    console.log(`${idx + 1}. ${inc.clientCompany} - ${inc.problemNature}`);
  });
  
  console.log('\n🗑️  Deleting...');
  
  // Supprimer
  await db.delete(incident).where(eq(incident.isTestData, true));
  
  console.log(`✅ ${count} test incidents deleted (+ chains & GPS points via CASCADE)\n`);
}

cleanupTestIncidents()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
