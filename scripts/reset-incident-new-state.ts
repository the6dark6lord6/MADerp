import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { incident } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { join } from 'path';
import { createInitialContext } from '@/lib/services/intervention-state-machine';

const dbPath = join(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

async function resetIncident() {
  const incidentId = process.argv[2] || 'NBWT-KylfjowDgwjuz8mA';
  const techId = 'hCWtNwZKAK9LstDu3HycMNPS15a5Og7c'; // Jean Tremblay
  
  console.info('\n🔄 Resetting incident to new state machine format...\n');
  
  // Create new initial context
  const initialContext = createInitialContext(incidentId);
  
  console.info('📋 New context:');
  console.info('  State:', initialContext.state);
  console.info('  Acceptance deadline:', initialContext.acceptanceDeadline);
  console.info('  Deliverables:', initialContext.deliverablesSubmitted);
  
  // Update incident
  await db
    .update(incident)
    .set({
      assignedTechId: techId,
      status: 'created',
      stateContext: JSON.stringify(initialContext),
      updatedAt: new Date(),
    })
    .where(eq(incident.id, incidentId));
  
  console.info('\n✅ Incident reset successfully!');
  console.info('   Status: created');
  console.info('   State: PENDING_ACCEPTANCE');
  console.info('   Timer: 10 minutes pour accepter');
  console.info('\nℹ️  Refresh page to see new UI with breadcrumb + timer\n');
}

resetIncident().catch(console.error);
