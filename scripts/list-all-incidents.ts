/**
 * Script: Lister TOUS les incidents dans la DB
 */

import { db } from '@/lib/db';
import { incident, user } from '@/db/schema';
import { eq } from 'drizzle-orm';

async function listAllIncidents() {
  console.log('📋 Liste Complète des Incidents\n');
  console.log('='.repeat(60));
  console.log('\n');

  const incidents = await db.select().from(incident);

  console.log(`Total: ${incidents.length} incidents\n`);

  if (incidents.length === 0) {
    console.log('⚠️  Base de données vide - aucun incident\n');
    return;
  }

  // Récupérer les noms des techs assignés
  for (const inc of incidents) {
    let techName = 'Non assigné';
    if (inc.assignedTechId) {
      const techUser = await db
        .select({ name: user.name })
        .from(user)
        .where(eq(user.id, inc.assignedTechId))
        .limit(1);
      techName = techUser[0]?.name || 'Inconnu';
    }

    console.log(`📌 Incident: ${inc.id}`);
    console.log(`   Client: ${inc.clientCompany}`);
    console.log(`   Status: ${inc.status}`);
    console.log(`   Tech: ${techName} ${inc.assignedTechId ? `(${inc.assignedTechId})` : ''}`);
    console.log(`   isTestData: ${inc.isTestData ? '🧪 TEST' : '✅ RÉEL'}`);
    console.log(`   Créé: ${new Date(inc.createdAt).toLocaleString()}`);
    if (inc.completedAt) {
      console.log(`   Complété: ${new Date(inc.completedAt).toLocaleString()}`);
    }
    console.log('');
  }

  console.log('─'.repeat(60));
  console.log('\n');

  // Statistiques
  const stats = {
    total: incidents.length,
    real: incidents.filter((i) => !i.isTestData).length,
    test: incidents.filter((i) => i.isTestData).length,
    assigned: incidents.filter((i) => i.assignedTechId).length,
    unassigned: incidents.filter((i) => !i.assignedTechId).length,
    created: incidents.filter((i) => i.status === 'created').length,
    assigned_status: incidents.filter((i) => i.status === 'assigned').length,
    in_progress: incidents.filter((i) => i.status === 'in_progress').length,
    completed: incidents.filter((i) => i.status === 'completed').length,
  };

  console.log('📊 Statistiques:\n');
  console.log(`   Total: ${stats.total}`);
  console.log(`   Réels: ${stats.real} (visibles toujours)`);
  console.log(`   Test: ${stats.test} (visibles seulement en DevMode)`);
  console.log('');
  console.log(`   Assignés: ${stats.assigned}`);
  console.log(`   Non assignés: ${stats.unassigned}`);
  console.log('');
  console.log(`   Created: ${stats.created}`);
  console.log(`   Assigned: ${stats.assigned_status}`);
  console.log(`   In Progress: ${stats.in_progress}`);
  console.log(`   Completed: ${stats.completed}`);
  console.log('\n');

  console.log('='.repeat(60));
}

listAllIncidents()
  .then(() => {
    console.log('\n✅ Liste complète\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erreur:', error);
    process.exit(1);
  });
