/**
 * Créer Incident de Test
 * 
 * Crée un incident complet pour tester le flow tech
 */

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../db/schema';
import { nanoid } from 'nanoid';
import { createInitialContext } from '../lib/services/intervention-state-machine';
import { createInterventionSiteGeofence } from '../lib/services/geofencing';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function createTestIncident() {
  console.info('🔧 Création d\'un incident de test...\n');

  try {
    // 1. Vérifier qu'on a au moins un user et un intervention type
    const users = await db.select().from(schema.user).limit(1);
    if (users.length === 0) {
      console.error('❌ Aucun utilisateur trouvé!');
      console.info('💡 Créez un utilisateur via /signup d\'abord\n');
      return;
    }

    const interventionTypes = await db.select().from(schema.interventionType).limit(1);
    if (interventionTypes.length === 0) {
      console.error('❌ Aucun type d\'intervention trouvé!');
      console.info('💡 Ajoutez un type réel (via UI ou script custom) avant de créer un incident de test.\n');
      return;
    }

    const techId = users[0].id;
    const interventionTypeId = interventionTypes[0].id;

    // 2. Créer l'incident
    const incidentId = nanoid();
    
    // Localisation: Matagami (km 0 Baie-James)
    const location = {
      lat: 49.7517,
      lng: -77.6328,
      address: 'Petro-Pass Relais Routiers, Matagami, QC',
    };

    const incident = {
      id: incidentId,
      status: 'assigned' as const,
      clientCompany: 'Transport ABC Inc.',
      clientPhone: '514-555-0100',
      clientEmail: 'dispatch@transportabc.ca',
      problemNature: 'Alternateur défectueux - Véhicule ne démarre plus',
      onsiteContactName: 'Pierre Tremblay',
      onsiteContactPhone: '819-555-0123',
      responsibleName: 'Marie Dispatcher',
      responsiblePhone: '819-555-0199',
      locationLat: location.lat,
      locationLng: location.lng,
      locationAddress: location.address,
      assignedTechId: techId,
      techPositionAtAssignmentLat: location.lat + 0.01, // 1km au sud
      techPositionAtAssignmentLng: location.lng + 0.01,
      interventionTypeId: interventionTypeId,
      stateContext: JSON.stringify(createInitialContext(incidentId)),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.insert(schema.incident).values(incident);
    console.info('✅ Incident créé:', incidentId);
    console.info(`   Client: ${incident.clientCompany}`);
    console.info(`   Problème: ${incident.problemNature}`);
    console.info(`   Tech assigné: ${techId}`);
    console.info(`   Localisation: ${location.address}\n`);

    // 3. Créer le geofence pour le site d'intervention
    const geofenceConfig = createInterventionSiteGeofence(
      incidentId,
      location.lat,
      location.lng,
      250 // 250m radius
    );

    await db.insert(schema.geofence).values({
      id: geofenceConfig.id,
      type: geofenceConfig.type,
      referenceId: geofenceConfig.referenceId,
      centerLat: geofenceConfig.centerLat,
      centerLng: geofenceConfig.centerLng,
      radiusMeters: geofenceConfig.radiusMeters,
      active: true,
      createdAt: new Date(),
    });

    console.info('✅ Geofence créé:', geofenceConfig.id);
    console.info(`   Type: ${geofenceConfig.type}`);
    console.info(`   Rayon: ${geofenceConfig.radiusMeters}m\n`);

    // 4. Afficher instructions
    console.info('='.repeat(80));
    console.info('\n🎉 Incident de test créé avec succès!\n');
    console.info('📱 Pour tester:');
    console.info('   1. Démarrer le serveur: npm run dev');
    console.info('   2. Aller à: http://localhost:3001/tech');
    console.info(`   3. Cliquer sur l'intervention "${incident.clientCompany}"`);
    console.info('   4. Tester le flow complet!\n');
    console.info('🔗 URL directe:');
    console.info(`   http://localhost:3001/intervention/${incidentId}\n`);

  } catch (error) {
    console.error('❌ Erreur lors de la création:', error);
    throw error;
  }
}

createTestIncident()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
