/**
 * Script: Vérifier les interventions visibles pour un tech
 */

import { db } from '@/lib/db';
import { incident, user } from '@/db/schema';
import { eq } from 'drizzle-orm';

async function checkTechInterventions() {
  console.log('🔍 Vérification Interventions Tech\n');
  console.log('='.repeat(60));
  console.log('\n');

  // 1. Trouver le tech
  const tech = await db
    .select()
    .from(user)
    .where(eq(user.email, 'tech@madservices.ca'))
    .limit(1);

  if (tech.length === 0) {
    console.log('❌ Tech non trouvé avec email tech@madservices.ca\n');
    return;
  }

  const techUser = tech[0];
  console.log(`👤 Tech: ${techUser.name} (ID: ${techUser.id})\n`);
  console.log('─'.repeat(60));
  console.log('\n');

  // 2. Chercher incidents assignés au tech
  const incidents = await db
    .select()
    .from(incident)
    .where(eq(incident.assignedTechId, techUser.id));

  console.log(`📋 Incidents assignés: ${incidents.length}\n`);

  if (incidents.length === 0) {
    console.log('⚠️  Aucun incident assigné à ce tech\n');
    console.log('💡 Actions:');
    console.log('   1. Login dispatcher');
    console.log('   2. Créer incident');
    console.log('   3. Assigner au tech\n');
    return;
  }

  // Grouper par status
  const byStatus = {
    created: incidents.filter((i) => i.status === 'created'),
    assigned: incidents.filter((i) => i.status === 'assigned'),
    in_progress: incidents.filter((i) => i.status === 'in_progress'),
    completed: incidents.filter((i) => i.status === 'completed'),
    cancelled: incidents.filter((i) => i.status === 'cancelled'),
  };

  console.log('📊 Par Status:\n');
  console.log(`   Created: ${byStatus.created.length}`);
  console.log(`   Assigned: ${byStatus.assigned.length}`);
  console.log(`   In Progress: ${byStatus.in_progress.length}`);
  console.log(`   Completed: ${byStatus.completed.length}`);
  console.log(`   Cancelled: ${byStatus.cancelled.length}\n`);

  console.log('─'.repeat(60));
  console.log('\n');

  // 3. Détails incidents actifs
  const activeIncidents = [...byStatus.assigned, ...byStatus.in_progress];
  if (activeIncidents.length > 0) {
    console.log(`🔄 Interventions ACTIVES (${activeIncidents.length}):\n`);
    activeIncidents.forEach((inc) => {
      console.log(`   - ${inc.id}`);
      console.log(`     Client: ${inc.clientCompany}`);
      console.log(`     Status: ${inc.status}`);
      console.log(`     isTestData: ${inc.isTestData ? '🧪 TEST' : '✅ RÉEL'}`);
      console.log(`     Créé: ${new Date(inc.createdAt).toLocaleString()}`);
      console.log('');
    });
  } else {
    console.log('⚠️  Aucune intervention active\n');
  }

  console.log('─'.repeat(60));
  console.log('\n');

  // 4. Détails incidents archivés
  if (byStatus.completed.length > 0) {
    console.log(`📦 Interventions ARCHIVÉES (${byStatus.completed.length}):\n`);
    byStatus.completed.forEach((inc) => {
      console.log(`   - ${inc.id}`);
      console.log(`     Client: ${inc.clientCompany}`);
      console.log(`     Status: ${inc.status}`);
      console.log(`     isTestData: ${inc.isTestData ? '🧪 TEST' : '✅ RÉEL'}`);
      console.log(`     Complété: ${inc.completedAt ? new Date(inc.completedAt).toLocaleString() : 'N/A'}`);
      console.log('');
    });
  } else {
    console.log('⚠️  Aucune intervention archivée\n');
  }

  console.log('='.repeat(60));
  console.log('\n');

  // 5. Diagnostic
  console.log('📊 DIAGNOSTIC:\n');

  if (incidents.length === 0) {
    console.log('   ⚠️  Aucun incident assigné au tech');
    console.log('   💡 Créer et assigner un incident depuis console dispatcher\n');
  } else {
    const realIncidents = incidents.filter((i) => !i.isTestData);
    const testIncidents = incidents.filter((i) => i.isTestData);

    console.log(`   Total: ${incidents.length}`);
    console.log(`   Réels: ${realIncidents.length} (doivent apparaître toujours)`);
    console.log(`   Test: ${testIncidents.length} (seulement en DevMode)\n`);

    if (realIncidents.length > 0) {
      console.log('   ✅ Des incidents réels existent');
      console.log('   💡 Ils devraient apparaître en mode normal ET dev\n');
    }

    if (activeIncidents.length === 0 && byStatus.completed.length > 0) {
      console.log('   ℹ️  Toutes les interventions sont complétées (archivées)');
      console.log('   💡 Click onglet "Archives" pour les voir\n');
    }
  }

  console.log('='.repeat(60));
}

checkTechInterventions()
  .then(() => {
    console.log('\n✅ Vérification complète\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erreur:', error);
    process.exit(1);
  });
