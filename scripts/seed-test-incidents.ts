/**
 * Script pour créer des incidents de TEST dans la DB
 * 
 * Crée 10 incidents variés avec:
 * - isTestData = true (visible seulement en DevMode)
 * - Status = completed
 * - Responsibility chains (billing_pending)
 * - State context réaliste (temps par phase)
 * - GPS tracking points
 * 
 * USAGE:
 * npm exec tsx scripts/seed-test-incidents.ts
 * 
 * CLEANUP:
 * npm exec tsx scripts/cleanup-test-incidents.ts
 */

import { db } from '../lib/db';
import { incident, responsibilityChain, gpsTrackingPoint, user } from '../db/schema';
import { sql, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

// Scenarios de test variés
const TEST_SCENARIOS = [
  {
    name: "Normal - Jour",
    clientCompany: "Transport Bolduc Inc.",
    problem: "Système hydraulique défaillant",
    assessmentMin: 30,
    diagnosticMin: 60,
    repairMin: 90,
    finalizationMin: 30,
    km: 85,
    hour: 14, // 14h = jour ($100 fee)
  },
  {
    name: "Groupe Minier Norand",
    clientCompany: "Groupe Minier Norand",
    problem: "Réparation transmission - Pièce spéciale",
    assessmentMin: 45,
    diagnosticMin: 75,
    repairMin: 90,
    finalizationMin: 30,
    km: 85,
    hour: 14,
  },
  {
    name: "Court - Matin",
    clientCompany: "Garage Pro-Tech",
    problem: "Courroie serpentine simple",
    assessmentMin: 10,
    diagnosticMin: 10,
    repairMin: 10,
    finalizationMin: 10,
    km: 20,
    hour: 9,
  },
  {
    name: "Long - Après-midi",
    clientCompany: "Industries Cascades",
    problem: "Refonte système électrique complet",
    assessmentMin: 60,
    diagnosticMin: 90,
    repairMin: 120,
    finalizationMin: 30,
    km: 150,
    hour: 15,
  },
  {
    name: "Nuit - Urgence",
    clientCompany: "Services d'Urgence MTL",
    problem: "Panne moteur critique - Nuit",
    assessmentMin: 30,
    diagnosticMin: 45,
    repairMin: 45,
    finalizationMin: 20,
    km: 50,
    hour: 22, // 22h = nuit ($175 fee)
  },
  {
    name: "Sur Place - Pas de déplacement",
    clientCompany: "Atelier MAD (interne)",
    problem: "Révision préventive standard",
    assessmentMin: 20,
    diagnosticMin: 30,
    repairMin: 30,
    finalizationMin: 10,
    km: 0, // Pas de déplacement
    hour: 11,
  },
  {
    name: "Gros Montant",
    clientCompany: "Mine Raglan - Glencore",
    problem: "Reconstruction complète transmission",
    assessmentMin: 90,
    diagnosticMin: 120,
    repairMin: 180,
    finalizationMin: 60,
    km: 250,
    hour: 8,
  },
  {
    name: "Petit Montant",
    clientCompany: "Dépanneur du Coin",
    problem: "Changement d'huile + filtre",
    assessmentMin: 5,
    diagnosticMin: 5,
    repairMin: 10,
    finalizationMin: 5,
    km: 15,
    hour: 10,
  },
  {
    name: "Moyen - Fin journée",
    clientCompany: "Construction Pomerleau",
    problem: "Réparation système de freinage",
    assessmentMin: 30,
    diagnosticMin: 45,
    repairMin: 60,
    finalizationMin: 20,
    km: 75,
    hour: 16,
  },
  {
    name: "Urgent - Proche deadline",
    clientCompany: "Cimenterie Lafarge",
    problem: "Courroie serpentine + tension",
    assessmentMin: 20,
    diagnosticMin: 25,
    repairMin: 25,
    finalizationMin: 10,
    km: 38,
    hour: 13,
  },
];

async function seedTestIncidents() {
  console.log('🌱 Seeding test incidents...\n');
  
  // 1. Trouver un user pour assigner les incidents
  const users = await db.select().from(user).limit(1);
  if (users.length === 0) {
    console.error('❌ Aucun user trouvé - impossible de créer incidents');
    return;
  }
  
  const techId = users[0].id;
  const accountingUserId = users[0].id; // Pour responsibility chain
  console.log(`✅ Tech ID: ${techId} (${users[0].email})\n`);
  
  // 2. Nettoyer d'abord les incidents de test existants
  console.log('🧹 Cleaning existing test incidents...');
  await db.delete(incident).where(eq(incident.isTestData, true));
  console.log('✅ Cleanup done\n');
  
  // 3. Créer les incidents de test
  for (let i = 0; i < TEST_SCENARIOS.length; i++) {
    const scenario = TEST_SCENARIOS[i];
    const incidentId = nanoid();
    
    console.log(`${i + 1}. Creating: ${scenario.clientCompany}`);
    
    // Calculer les timestamps
    const now = Math.floor(Date.now() / 1000);
    const daysAgo = Math.floor(Math.random() * 3) + 1; // 1-3 jours
    const completedAt = now - (daysAgo * 24 * 60 * 60);
    
    // Build state context avec temps réalistes
    const totalBillableMin = 
      scenario.assessmentMin + 
      scenario.diagnosticMin + 
      scenario.repairMin + 
      scenario.finalizationMin;
    
    // Créer timestamps pour chaque phase
    const baseTime = completedAt - (totalBillableMin * 60);
    const assessmentStart = baseTime;
    const diagnosticStart = assessmentStart + (scenario.assessmentMin * 60);
    const repairStart = diagnosticStart + (scenario.diagnosticMin * 60);
    const finalizationStart = repairStart + (scenario.repairMin * 60);
    const completed = finalizationStart + (scenario.finalizationMin * 60);
    
    const stateContext = {
      currentState: 'completed',
      assessmentStartTime: new Date(assessmentStart * 1000).toISOString(),
      diagnosticStartTime: new Date(diagnosticStart * 1000).toISOString(),
      repairStartTime: new Date(repairStart * 1000).toISOString(),
      finalizationStartTime: new Date(finalizationStart * 1000).toISOString(),
      completedTime: new Date(completed * 1000).toISOString(),
    };
    
    // Créer l'incident
    await db.insert(incident).values({
      id: incidentId,
      status: 'completed',
      clientCompany: scenario.clientCompany,
      clientPhone: '514-555-0100',
      clientEmail: `test-${i}@madservices.test`,
      problemNature: scenario.problem,
      onsiteContactName: 'Contact Test',
      onsiteContactPhone: '514-555-0100',
      responsibleName: 'Responsable Test',
      responsiblePhone: '514-555-0100',
      locationLat: 45.5017 + (Math.random() * 0.1),
      locationLng: -73.5673 + (Math.random() * 0.1),
      locationAddress: `123 Rue Test ${i + 1}, Montréal, QC`,
      assignedTechId: techId,
      stateContext: JSON.stringify(stateContext),
      completedAt: sql`${completed}`,
      createdAt: sql`${baseTime}`,
      updatedAt: sql`${completed}`,
      isTestData: true, // ⭐ FLAG TEST DATA
    });
    
    console.log(`   ✅ Incident created: ${incidentId}`);
    console.log(`   ⏱️  Billable: ${totalBillableMin}min (${Math.floor(totalBillableMin/60)}h ${totalBillableMin%60}min)`);
    console.log(`   🚗 Distance: ${scenario.km}km`);
    
    // Créer GPS tracking points si km > 0
    if (scenario.km > 0) {
      const pointsCount = Math.ceil(scenario.km / 10); // 1 point tous les 10km
      for (let j = 0; j < pointsCount; j++) {
        const pointTime = baseTime + (j * 300); // 1 point toutes les 5 min
        await db.insert(gpsTrackingPoint).values({
          id: nanoid(),
          incidentId,
          techId,
          timestamp: sql`${pointTime}`,
          lat: 45.5017 + (Math.random() * 0.1),
          lng: -73.5673 + (Math.random() * 0.1),
          accuracyMeters: 10,
          source: 'phone',
          conflict: false,
          optimistic: false,
        });
      }
      console.log(`   📍 ${pointsCount} GPS points created`);
    }
    
    // Créer responsibility chain (billing_pending)
    const chainId = nanoid();
    const deadline = completed + (24 * 60 * 60); // +24h
    
    await db.insert(responsibilityChain).values({
      id: chainId,
      incidentId,
      currentHolder: accountingUserId,
      currentHolderRole: 'accounting',
      stage: 'billing_pending',
      receivedAt: sql`${completed}`,
      expectedHandoffMinutes: 1440, // 24h
      overdueAt: sql`${deadline}`,
      isOverdue: false,
    });
    
    console.log(`   🔗 Responsibility chain created`);
    console.log('');
  }
  
  console.log(`\n✅ ${TEST_SCENARIOS.length} test incidents created!`);
  console.log('\n💡 Pour les voir:');
  console.log('   1. Aller en Super Admin');
  console.log('   2. Activer Dev Mode');
  console.log('   3. Aller en Console Comptable');
  console.log('   4. Les 10 incidents test apparaîtront avec badge 🧪 TEST\n');
  console.log('🧹 Pour nettoyer:');
  console.log('   npm exec tsx scripts/cleanup-test-incidents.ts\n');
}

seedTestIncidents()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
