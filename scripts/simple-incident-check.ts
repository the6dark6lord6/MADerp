import { db } from '@/lib/db';
import { incident } from '@/db/schema';

async function check() {
  const incidents = await db.select({
    id: incident.id,
    company: incident.clientCompany,
    status: incident.status,
    techId: incident.assignedTechId,
    isTest: incident.isTestData,
  }).from(incident);

  console.table(incidents);
  console.log(`\nTotal: ${incidents.length}`);
  console.log(`Réels: ${incidents.filter(i => !i.isTest).length}`);
  console.log(`Test: ${incidents.filter(i => i.isTest).length}`);
}

check().then(() => process.exit(0)).catch(console.error);
