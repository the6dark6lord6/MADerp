import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { incident, user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { join } from 'path';
import { nanoid } from 'nanoid';
import { createInitialContext } from '@/lib/services/intervention-state-machine';

const dbPath = join(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

async function createTestIncident() {
  console.info('\n📋 Creating test incident with timer...\n');
  
  // Get Jean Tremblay
  const [tech] = await db
    .select()
    .from(user)
    .where(eq(user.email, 'jean.tremblay@madservices.pro'))
    .limit(1);
  
  if (!tech) {
    console.info('❌ Tech not found');
    return;
  }
  
  console.info(`✅ Found tech: ${tech.name} (${tech.id})`);
  
  // Create incident ID
  const incidentId = nanoid();
  
  // Initialize state machine context - Timer démarre MAINTENANT
  const initialContext = createInitialContext(incidentId);
  
  console.info('\n📊 Initial context:');
  console.info('  State:', initialContext.state);
  console.info('  Acceptance deadline:', initialContext.acceptanceDeadline);
  console.info('  Timer: 10 minutes pour accepter');
  
  // Create incident
  await db.insert(incident).values({
    id: incidentId,
    status: 'created',
    clientCompany: 'Transport XYZ Inc.',
    clientPhone: '418-555-0101',
    clientEmail: 'dispatch@transportxyz.ca',
    problemNature: 'Freins défectueux - Urgence',
    onsiteContactName: 'Michel Lapointe',
    onsiteContactPhone: '418-555-0199',
    responsibleName: 'Michel Lapointe',
    responsiblePhone: '418-555-0199',
    locationLat: 48.42, // Somewhere in Quebec
    locationLng: -71.05,
    locationAddress: '789 Route 138, Baie-Saint-Paul, QC',
    assignedTechId: tech.id, // Assigned to Jean
    interventionTypeId: null, // No specific type for now
    
    // State machine context - Timer démarre dès la création ✅
    stateContext: JSON.stringify(initialContext),
    
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  
  console.info('\n✅ Incident created successfully!');
  console.info('   ID:', incidentId);
  console.info('   Assigned to:', tech.name);
  console.info('   State: PENDING_ACCEPTANCE');
  console.info('   Timer: STARTED ⏱️ (10 minutes)');
  console.info('\n📍 URL:');
  console.info(`   http://localhost:3000/intervention/${incidentId}`);
  console.info('\n🎯 Timer démarre dès maintenant - Hot Potato lancée!\n');
}

createTestIncident().catch(console.error);
