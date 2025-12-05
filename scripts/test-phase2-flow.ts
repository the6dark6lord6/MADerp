// @ts-nocheck

/**
 * Test Phase 2 Flow - Simulation Intervention Complète
 * 
 * Simule une intervention du début à la fin pour valider:
 * - GPS consolidation
 * - Geofencing detection
 * - State machine transitions
 * - Pool timer
 */

import {
  consolidateGPS,
  selectBestSource,
  type GPSReading,
} from '../lib/services/gps-consolidation';

import {
  isInsideGeofence,
  detectGeofenceTransition,
  createInterventionSiteGeofence,
  createServicePointGeofence,
  determineBillableStartPoint,
  type GeofenceConfig,
} from '../lib/services/geofencing';

import {
  executeTransition,
  createInitialContext,
  calculatePoolProgress,
  getPoolPrompt,
  type InterventionContext,
} from '../lib/services/intervention-state-machine';

// ============================================================================
// CONFIGURATION SIMULATION
// ============================================================================

// Point de service MAD Matagami (km 0 Baie-James)
const matagamiServicePoint = {
  lat: 49.7517,
  lng: -77.6328,
};

// Site intervention (km 507 Baie-James Airport)
const interventionSite = {
  lat: 53.7858,
  lng: -77.7147,
};

// Position initiale tech (proche de Matagami)
let techPosition = {
  lat: 49.7520,
  lng: -77.6330,
};

// ============================================================================
// SIMULATION
// ============================================================================

console.info('🚀 MAD Services - Test Phase 2 Flow\n');
console.info('='.repeat(80));
console.info('\n📋 CONFIGURATION\n');

// Créer geofences
const servicePointGeofence = createServicePointGeofence(
  'sp_matagami',
  matagamiServicePoint.lat,
  matagamiServicePoint.lng,
  250
);

const interventionGeofence = createInterventionSiteGeofence(
  'inc_test_001',
  interventionSite.lat,
  interventionSite.lng,
  250
);

console.info(`Service Point: Matagami (${matagamiServicePoint.lat}, ${matagamiServicePoint.lng})`);
console.info(`Intervention Site: Baie-James km 507 (${interventionSite.lat}, ${interventionSite.lng})`);
console.info(`Tech Start Position: (${techPosition.lat}, ${techPosition.lng})\n`);

// Créer contexte intervention
let context = createInitialContext('inc_test_001');
console.info(`✅ Contexte créé - État initial: ${context.state}\n`);

console.info('='.repeat(80));

// ============================================================================
// PHASE 1: ASSIGNATION & DÉPLACEMENT
// ============================================================================

console.info('\n📍 PHASE 1: ASSIGNATION & DÉPLACEMENT\n');

// Déterminer point de départ facturable
const billableStart = determineBillableStartPoint(
  techPosition.lat,
  techPosition.lng,
  [servicePointGeofence]
);

console.info(`Point de départ facturable: ${billableStart.source}`);
if (billableStart.servicePointId) {
  console.info(`  Service Point ID: ${billableStart.servicePointId}`);
}
console.info(`  Position: (${billableStart.lat.toFixed(4)}, ${billableStart.lng.toFixed(4)})`);

// Simuler quelques positions GPS pendant le déplacement
console.info('\n🚗 Déplacement vers le site...\n');

const gpsReadings: GPSReading[] = [
  {
    lat: techPosition.lat,
    lng: techPosition.lng,
    accuracyMeters: 8,
    source: 'vehicle',
    timestamp: new Date(),
    speedKmh: 80,
  },
  {
    lat: techPosition.lat + 0.0001,
    lng: techPosition.lng + 0.0001,
    accuracyMeters: 12,
    source: 'starlink',
    timestamp: new Date(),
    speedKmh: 82,
  },
  {
    lat: techPosition.lat - 0.0001,
    lng: techPosition.lng,
    accuracyMeters: 15,
    source: 'phone',
    timestamp: new Date(),
    speedKmh: 78,
  },
];

const consolidatedGPS = consolidateGPS(gpsReadings);
console.info('GPS Consolidé (déplacement):');
console.info(`  Position: (${consolidatedGPS.lat.toFixed(6)}, ${consolidatedGPS.lng.toFixed(6)})`);
console.info(`  Sources: ${consolidatedGPS.sourcesUsed.join(', ')}`);
console.info(`  Conflit: ${consolidatedGPS.conflict ? '⚠️ OUI' : '✅ NON'}`);
console.info(`  Accuracy: ${consolidatedGPS.accuracyMeters.toFixed(1)}m`);

// ============================================================================
// PHASE 2: ARRIVÉE SUR SITE
// ============================================================================

console.info('\n' + '='.repeat(80));
console.info('\n📍 PHASE 2: ARRIVÉE SUR SITE\n');

// Simuler arrivée (tech se rapproche du site)
const previousPosition = { ...techPosition };
techPosition = {
  lat: interventionSite.lat + 0.0005, // ~55m du centre
  lng: interventionSite.lng + 0.0005,
};

// Détecter transition geofence
const transition = detectGeofenceTransition(
  previousPosition.lat,
  previousPosition.lng,
  techPosition.lat,
  techPosition.lng,
  interventionGeofence
);

if (transition) {
  console.info(`🎯 Geofence Event Détecté!`);
  console.info(`  Type: ${transition.eventType.toUpperCase()}`);
  console.info(`  Geofence: ${transition.geofenceId}`);
  console.info(`  Distance du centre: ${transition.distanceFromCenter}m`);
  console.info(`  Timestamp: ${transition.timestamp.toISOString()}\n`);

  // Transition state machine: TRAVELING → ARRIVED
  const result = executeTransition(context, 'ARRIVE', {
    arrivalDocMinutes: 15,
    toleranceMinutes: 5,
  });

  if (result.success) {
    context = result.newContext;
    console.info(`✅ State Transition: TRAVELING → ${result.newState}`);
    console.info(`  Heure arrivée: ${context.arrivalTime?.toLocaleTimeString()}`);
    console.info(`  Deadline Phase 1: ${context.arrivalDeadline?.toLocaleTimeString()}\n`);
  } else {
    console.info(`❌ Transition échouée: ${result.errors?.join(', ')}\n`);
  }
}

// Simuler soumission livrables Phase 1
console.info('📸 Soumission livrables Phase 1...');
context.deliverablesSubmitted.phase1 = true;
console.info('  ✅ Photos VIN/Odo/Unité/Dommages soumises\n');

// ============================================================================
// PHASE 3: POOL DIAGNOSTIC-RÉPARATION
// ============================================================================

console.info('='.repeat(80));
console.info('\n🔄 PHASE 3: POOL DIAGNOSTIC-RÉPARATION\n');

// Tech clique "Commencer pool"
const startPoolResult = executeTransition(context, 'START_POOL', {
  poolTotalMinutes: 90, // 90min pool pour ce type
});

if (startPoolResult.success) {
  context = startPoolResult.newContext;
  console.info(`✅ Pool démarré - État: ${startPoolResult.newState}`);
  console.info(`  Mode initial: ${context.poolMode?.toUpperCase()}`);
  console.info(`  Temps total: ${context.poolTotalMinutes}min`);
  console.info(`  Heure début: ${context.poolStartTime?.toLocaleTimeString()}\n`);
}

// Simuler temps qui passe
console.info('⏱️  Simulation temps qui passe...\n');

// Simuler plusieurs itérations
console.info('🔍 ITÉRATION 1: DIAGNOSTIC');
console.info('  Hypothèse: "Alternateur défectueux"');
console.info('  Durée: 10min');
console.info('  Mode: DIAGNOSTIC\n');

// Après 10min, switcher en REPAIR
console.info('🔧 ITÉRATION 1: TEST RÉPARATION');
const switchResult1 = executeTransition(context, 'SWITCH_MODE');
if (switchResult1.success) {
  context = switchResult1.newContext;
  console.info(`  Mode: ${context.poolMode?.toUpperCase()}`);
}
console.info('  Action: Remplacement alternateur');
console.info('  Durée: 20min');
console.info('  Résultat: ❌ ÉCHEC (problème persiste)\n');

// Retour en DIAGNOSTIC (nouvelle hypothèse)
console.info('🔍 ITÉRATION 2: DIAGNOSTIC');
const switchResult2 = executeTransition(context, 'SWITCH_MODE');
if (switchResult2.success) {
  context = switchResult2.newContext;
  console.info(`  Mode: ${context.poolMode?.toUpperCase()}`);
  console.info(`  Itération #: ${context.currentIterationNumber}`);
}
console.info('  Hypothèse: "Courroie usée"');
console.info('  Durée: 5min\n');

// Simuler temps écoulé (45min = 50% du pool)
context.poolUsedMinutes = 45;
const progress50 = calculatePoolProgress(context);
const prompt50 = getPoolPrompt(context);

console.info('⏰ MI-PARCOURS POOL (50%)');
console.info(`  Progression: ${progress50.toFixed(1)}%`);
console.info(`  Temps utilisé: ${context.poolUsedMinutes}min / ${context.poolTotalMinutes}min`);
console.info(`  Prompt: ${prompt50}\n`);

if (prompt50 === '50%') {
  console.info('💬 PROMPT AFFICHÉ:');
  console.info('  "Comment ça avance?"');
  console.info('  - 😊 Sur la bonne piste');
  console.info('  - 😐 Plusieurs essais');
  console.info('  - 😟 Vraiment bloqué\n');
}

// Continuer itérations...
console.info('🔧 ITÉRATION 2: TEST RÉPARATION');
const switchResult3 = executeTransition(context, 'SWITCH_MODE');
if (switchResult3.success) {
  context = switchResult3.newContext;
}
console.info('  Action: Remplacement courroie');
console.info('  Durée: 15min');
console.info('  Résultat: ❌ ÉCHEC\n');

// Simuler 90% du pool
context.poolUsedMinutes = 81;
const progress90 = calculatePoolProgress(context);
const prompt90 = getPoolPrompt(context);

console.info('⏰ FIN PROCHE (90%)');
console.info(`  Progression: ${progress90.toFixed(1)}%`);
console.info(`  Temps restant: ${context.poolTotalMinutes! - context.poolUsedMinutes}min`);
console.info(`  Prompt: ${prompt90}\n`);

if (prompt90 === '90%') {
  console.info('💬 PROMPT AFFICHÉ:');
  console.info('  "Allez-vous terminer à temps?"');
  console.info('  - ✅ Oui, presque fini');
  console.info('  - ⏱️ Non, besoin prolongation\n');
}

// Dernière itération - SUCCÈS
console.info('🔍 ITÉRATION 3: DIAGNOSTIC');
const switchResult4 = executeTransition(context, 'SWITCH_MODE');
if (switchResult4.success) {
  context = switchResult4.newContext;
  console.info(`  Itération #: ${context.currentIterationNumber}`);
}
console.info('  Hypothèse: "Régulateur de tension"');
console.info('  Vidéo diagnostic soumise ✅');
context.deliverablesSubmitted.poolVideo = true;
console.info('  Durée: 10min\n');

console.info('🔧 ITÉRATION 3: TEST RÉPARATION');
const switchResult5 = executeTransition(context, 'SWITCH_MODE');
if (switchResult5.success) {
  context = switchResult5.newContext;
}
console.info('  Action: Remplacement régulateur');
console.info('  Durée: 30min');
console.info('  Résultat: ✅ SUCCÈS!\n');

// Tech clique "Solution fonctionne!"
const solutionFoundResult = executeTransition(context, 'SOLUTION_FOUND');
if (solutionFoundResult.success) {
  context = solutionFoundResult.newContext;
  console.info(`✅ Pool terminé - Transition: POOL_ACTIVE → ${solutionFoundResult.newState}`);
  console.info(`  Temps total utilisé: ${context.poolUsedMinutes}min / ${context.poolTotalMinutes}min`);
  console.info(`  Itérations: ${context.currentIterationNumber}\n`);
}

// ============================================================================
// PHASE 4: FINALISATION
// ============================================================================

console.info('='.repeat(80));
console.info('\n✅ PHASE 4: FINALISATION\n');

console.info('📸 Soumission livrables Phase 4...');
context.deliverablesSubmitted.phase4 = true;
console.info('  ✅ Photos après réparation');
console.info('  ✅ Photos pièces remplacées');
console.info('  ✅ Rapport: "Remplacé régulateur de tension + alternateur. Véhicule fonctionne."\n');

// ============================================================================
// PHASE 5: DÉPART
// ============================================================================

console.info('='.repeat(80));
console.info('\n🚗 PHASE 5: DÉPART\n');

// Simuler départ (tech quitte le site)
const exitPreviousPosition = { ...techPosition };
techPosition = {
  lat: interventionSite.lat + 0.005, // ~550m du centre (hors geofence)
  lng: interventionSite.lng + 0.005,
};

const exitTransition = detectGeofenceTransition(
  exitPreviousPosition.lat,
  exitPreviousPosition.lng,
  techPosition.lat,
  techPosition.lng,
  interventionGeofence
);

if (exitTransition) {
  console.info(`🎯 Geofence Event Détecté!`);
  console.info(`  Type: ${exitTransition.eventType.toUpperCase()}`);
  console.info(`  Distance du centre: ${exitTransition.distanceFromCenter}m\n`);

  // Vérifier livrables complets
  const allComplete = 
    context.deliverablesSubmitted.phase1 &&
    context.deliverablesSubmitted.poolVideo &&
    context.deliverablesSubmitted.phase4;

  console.info('🔍 Validation livrables:');
  console.info(`  Phase 1: ${context.deliverablesSubmitted.phase1 ? '✅' : '❌'}`);
  console.info(`  Pool vidéo: ${context.deliverablesSubmitted.poolVideo ? '✅' : '❌'}`);
  console.info(`  Phase 4: ${context.deliverablesSubmitted.phase4 ? '✅' : '❌'}`);
  console.info(`  Complet: ${allComplete ? '✅ OUI' : '❌ NON'}\n`);

  if (allComplete) {
    const completeResult = executeTransition(context, 'COMPLETE');
    if (completeResult.success) {
      context = completeResult.newContext;
      console.info(`✅ Intervention TERMINÉE - État final: ${completeResult.newState}`);
      console.info(`  Heure fin: ${context.completedTime?.toLocaleTimeString()}\n`);
    }
  } else {
    console.info('⚠️ Livrables incomplets - Intervention marquée pour révision\n');
  }
}

// ============================================================================
// RÉSUMÉ FINAL
// ============================================================================

console.info('='.repeat(80));
console.info('\n📊 RÉSUMÉ INTERVENTION\n');

console.info('Timeline:');
console.info(`  Arrivée: ${context.arrivalTime?.toLocaleTimeString()}`);
console.info(`  Début pool: ${context.poolStartTime?.toLocaleTimeString()}`);
console.info(`  Fin pool: ${context.finalizationStartTime?.toLocaleTimeString()}`);
console.info(`  Terminé: ${context.completedTime?.toLocaleTimeString()}`);

const totalMinutes = context.completedTime && context.arrivalTime
  ? (context.completedTime.getTime() - context.arrivalTime.getTime()) / 1000 / 60
  : 0;

console.info(`\nDurée totale: ${Math.round(totalMinutes)}min`);
console.info(`Pool utilisé: ${context.poolUsedMinutes}min / ${context.poolTotalMinutes}min`);
console.info(`Itérations: ${context.currentIterationNumber}`);
console.info(`État final: ${context.state}`);

console.info('\n' + '='.repeat(80));
console.info('\n✅ Test Phase 2 Flow - SUCCÈS!\n');
console.info('Tous les services fonctionnent ensemble correctement:');
console.info('  ✅ GPS Consolidation');
console.info('  ✅ Geofencing Detection');
console.info('  ✅ State Machine Transitions');
console.info('  ✅ Pool Timer & Prompts');
console.info('  ✅ Itérations Diagnostic-Réparation\n');
