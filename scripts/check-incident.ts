import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { incident } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { join } from 'path';

const dbPath = join(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

async function checkIncident() {
  const incidentId = process.argv[2] || 'NBWT-KylfjowDgwjuz8mA';
  
  console.info(`\n🔍 Checking incident: ${incidentId}\n`);
  
  const [inc] = await db
    .select()
    .from(incident)
    .where(eq(incident.id, incidentId))
    .limit(1);
  
  if (!inc) {
    console.info('❌ Incident not found');
    return;
  }
  
  console.info('📋 Incident Details:');
  console.info('  ID:', inc.id);
  console.info('  Status:', inc.status);
  console.info('  Client:', inc.clientCompany);
  console.info('  Problem:', inc.problemNature);
  console.info('  Assigned Tech ID:', inc.assignedTechId || '❌ NOT ASSIGNED');
  console.info('  State Context:', inc.stateContext ? '✅ EXISTS' : '❌ NULL');
  
  if (inc.stateContext) {
    const context = JSON.parse(inc.stateContext as string);
    console.info('\n  State:', context.state);
    console.info('  Full Context:', JSON.stringify(context, null, 2));
  }
  
  console.info('\n');
}

checkIncident().catch(console.error);
