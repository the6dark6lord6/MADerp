import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { incident, user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { join } from 'path';

const dbPath = join(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

async function reassignIncident() {
  const incidentId = 'NBWT-KylfjowDgwjuz8mA';
  const techEmail = 'jean.tremblay@madservices.pro';
  
  console.info(`\n🔄 Reassigning incident ${incidentId} to ${techEmail}\n`);
  
  // Get tech
  const [tech] = await db
    .select()
    .from(user)
    .where(eq(user.email, techEmail))
    .limit(1);
  
  if (!tech) {
    console.info('❌ Tech not found');
    return;
  }
  
  console.info(`✅ Found tech: ${tech.name} (${tech.id})`);
  
  // Get incident
  const [inc] = await db
    .select()
    .from(incident)
    .where(eq(incident.id, incidentId))
    .limit(1);
  
  if (!inc) {
    console.info('❌ Incident not found');
    return;
  }
  
  console.info(`✅ Found incident: ${inc.clientCompany}`);
  console.info(`   Current tech: ${inc.assignedTechId || 'NONE'}`);
  
  // Reassign
  await db
    .update(incident)
    .set({
      assignedTechId: tech.id,
      status: 'created', // Reset to allow re-acceptance
      stateContext: null, // Clear state context to allow re-acceptance
      updatedAt: new Date(),
    })
    .where(eq(incident.id, incidentId));
  
  console.info(`\n✅ Incident reassigned to ${tech.name}`);
  console.info(`   Status reset to: created`);
  console.info(`   State context: cleared`);
  console.info(`\nℹ️  Tech can now accept the intervention\n`);
}

reassignIncident().catch(console.error);
