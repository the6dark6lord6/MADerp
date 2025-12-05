/**
 * Script pour vérifier les incidents dans la DB
 */

import { db } from '../lib/db';
import { incident } from '../db/schema';

async function checkIncidents() {
  console.log('🔍 Vérification des incidents dans la DB...\n');
  
  const incidents = await db.select().from(incident).limit(20);
  
  console.log(`📊 Total incidents trouvés: ${incidents.length}\n`);
  
  if (incidents.length === 0) {
    console.log('❌ Aucun incident trouvé dans la DB');
    console.log('💡 Il faut créer des incidents de test ou compléter des interventions réelles\n');
    return;
  }
  
  incidents.forEach((inc, idx) => {
    console.log(`${idx + 1}. ${inc.id}`);
    console.log(`   Status: ${inc.status}`);
    console.log(`   Client: ${inc.clientCompany}`);
    console.log(`   Incident: ${inc.problemNature}`);
    console.log(`   Created: ${inc.createdAt}`);
    console.log('');
  });
  
  // Compter par status
  const byStatus = incidents.reduce((acc, inc) => {
    acc[inc.status] = (acc[inc.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  console.log('\n📈 Par statut:');
  Object.entries(byStatus).forEach(([status, count]) => {
    console.log(`   ${status}: ${count}`);
  });
}

checkIncidents()
  .then(() => {
    console.log('\n✅ Done');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
