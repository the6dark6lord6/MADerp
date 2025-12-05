/**
 * Test API Endpoints
 * 
 * Script pour tester les endpoints API créés pour Phase 2
 * Nécessite que le serveur dev soit en cours d'exécution
 */

const BASE_URL = 'http://localhost:3001';

async function testEndpoints() {
  console.info('🧪 Test API Endpoints Phase 2\n');
  console.info('='.repeat(80));
  console.info('\n⚠️  Assurez-vous que le serveur dev est démarré (npm run dev)\n');

  // IDs de test
  const testIncidentId = 'test_inc_' + Date.now();
  const testTechId = 'test_tech_001';

  try {
    // ========================================================================
    // TEST 1: State Transition - ARRIVE
    // ========================================================================
    console.info('📍 TEST 1: POST /api/intervention/[id]/transition (ARRIVE)\n');

    const arriveResponse = await fetch(`${BASE_URL}/api/intervention/${testIncidentId}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transition: 'ARRIVE',
        payload: {
          arrivalDocMinutes: 15,
          toleranceMinutes: 5,
        },
        userId: testTechId,
      }),
    });

    const arriveData = await arriveResponse.json();
    console.info('Response:', JSON.stringify(arriveData, null, 2));
    console.info(`Status: ${arriveResponse.status}`);
    
    if (arriveResponse.status === 404) {
      console.info('\n⚠️  Incident not found - This is expected for a test incident');
      console.info('   In real usage, incident would be created first via UI\n');
    } else if (arriveData.success) {
      console.info(`✅ State: ${arriveData.state}`);
      console.info(`✅ Arrival time: ${arriveData.context.arrivalTime}\n`);
    }

    // ========================================================================
    // TEST 2: GPS Tracking
    // ========================================================================
    console.info('='.repeat(80));
    console.info('\n📡 TEST 2: POST /api/gps/track\n');

    const gpsResponse = await fetch(`${BASE_URL}/api/gps/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        incidentId: testIncidentId,
        techId: testTechId,
        readings: [
          {
            lat: 48.071634,
            lng: -77.382723,
            accuracyMeters: 10,
            source: 'vehicle',
            timestamp: new Date().toISOString(),
            speedKmh: 80,
          },
          {
            lat: 48.071700,
            lng: -77.382800,
            accuracyMeters: 15,
            source: 'starlink',
            timestamp: new Date().toISOString(),
            speedKmh: 82,
          },
        ],
      }),
    });

    const gpsData = await gpsResponse.json();
    console.info('Response:', JSON.stringify(gpsData, null, 2));
    console.info(`Status: ${gpsResponse.status}`);
    
    if (gpsData.success) {
      console.info(`✅ Position: (${gpsData.trackingPoint.lat}, ${gpsData.trackingPoint.lng})`);
      console.info(`✅ Conflict: ${gpsData.trackingPoint.conflict}`);
      console.info(`✅ Geofence events: ${gpsData.geofenceEvents.length}\n`);
    }

    // ========================================================================
    // TEST 3: Submit Iteration
    // ========================================================================
    console.info('='.repeat(80));
    console.info('\n🔄 TEST 3: POST /api/intervention/[id]/iteration\n');

    const iterationResponse = await fetch(`${BASE_URL}/api/intervention/${testIncidentId}/iteration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        techId: testTechId,
        iterationNumber: 1,
        hypothesis: 'Alternateur défectueux',
        hypothesisVideoUrl: 'https://example.com/video1.mp4',
        hypothesisPhotoUrls: ['photo1.jpg', 'photo2.jpg'],
        mode: 'diagnostic',
        testDescription: null,
        testOutcome: 'in_progress',
        durationMinutes: 10,
      }),
    });

    const iterationData = await iterationResponse.json();
    console.info('Response:', JSON.stringify(iterationData, null, 2));
    console.info(`Status: ${iterationResponse.status}`);
    
    if (iterationResponse.status === 404) {
      console.info('\n⚠️  Incident not found - Expected for test incident\n');
    } else if (iterationData.success) {
      console.info(`✅ Iteration #${iterationData.iteration.iterationNumber} created`);
      console.info(`✅ Mode: ${iterationData.iteration.mode}\n`);
    }

    // ========================================================================
    // TEST 4: Get Iterations
    // ========================================================================
    console.info('='.repeat(80));
    console.info('\n📋 TEST 4: GET /api/intervention/[id]/iteration\n');

    const getIterationsResponse = await fetch(`${BASE_URL}/api/intervention/${testIncidentId}/iteration`);
    const getIterationsData = await getIterationsResponse.json();
    
    console.info('Response:', JSON.stringify(getIterationsData, null, 2));
    console.info(`Status: ${getIterationsResponse.status}`);
    
    if (getIterationsData.success) {
      console.info(`✅ Iterations found: ${getIterationsData.iterations.length}\n`);
    }

    // ========================================================================
    // TEST 5: Get State
    // ========================================================================
    console.info('='.repeat(80));
    console.info('\n📊 TEST 5: GET /api/intervention/[id]/state\n');

    const getStateResponse = await fetch(`${BASE_URL}/api/intervention/${testIncidentId}/state`);
    const getStateData = await getStateResponse.json();
    
    console.info('Response:', JSON.stringify(getStateData, null, 2));
    console.info(`Status: ${getStateResponse.status}`);
    
    if (getStateResponse.status === 404) {
      console.info('\n⚠️  Incident not found - Expected for test incident\n');
    } else if (getStateData.success) {
      console.info(`✅ State: ${getStateData.state}`);
      console.info(`✅ Pool progress: ${getStateData.poolProgress}%`);
      console.info(`✅ Current prompt: ${getStateData.currentPrompt}\n`);
    }

    // ========================================================================
    // RÉSUMÉ
    // ========================================================================
    console.info('='.repeat(80));
    console.info('\n📊 RÉSUMÉ DES TESTS\n');
    console.info('Endpoints testés:');
    console.info(`  POST /api/intervention/[id]/transition - ${arriveResponse.status}`);
    console.info(`  POST /api/gps/track - ${gpsResponse.status}`);
    console.info(`  POST /api/intervention/[id]/iteration - ${iterationResponse.status}`);
    console.info(`  GET  /api/intervention/[id]/iteration - ${getIterationsResponse.status}`);
    console.info(`  GET  /api/intervention/[id]/state - ${getStateResponse.status}`);
    console.info('\n💡 Note: Status 404 pour endpoints incident est normal (test incident)');
    console.info('   Les endpoints GPS fonctionnent car ils créent les données directement\n');

  } catch (error: any) {
    console.error('\n❌ Erreur lors des tests:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.info('\n⚠️  Le serveur dev n\'est pas démarré!');
      console.info('   Exécutez: npm run dev\n');
    }
  }
}

// Exécution
console.info('Starting tests in 2 seconds...\n');
setTimeout(testEndpoints, 2000);
