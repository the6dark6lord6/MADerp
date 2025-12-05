/**
 * Check incidents in database
 */

import { db } from '../lib/db';
import { incident } from '../db/schema';
import { sql } from 'drizzle-orm';

async function checkIncidents() {
  console.log('🔍 Checking incidents in database...\n');
  
  // Count all incidents (including deleted)
  const allIncidents = await db.select().from(incident);
  console.log(`Total incidents in DB: ${allIncidents.length}`);
  
  // Count active incidents (deleted_at IS NULL)
  const activeIncidents = await db.select()
    .from(incident)
    .where(sql`${incident.deletedAt} IS NULL`);
  console.log(`Active incidents (deleted_at IS NULL): ${activeIncidents.length}`);
  
  // Count deleted incidents
  const deletedIncidents = await db.select()
    .from(incident)
    .where(sql`${incident.deletedAt} IS NOT NULL`);
  console.log(`Deleted incidents (deleted_at IS NOT NULL): ${deletedIncidents.length}`);
  
  console.log('\n📊 Breakdown:');
  console.log('─'.repeat(60));
  
  if (allIncidents.length > 0) {
    console.log('\nAll incidents:');
    allIncidents.forEach((inc, i) => {
      console.log(`  ${i + 1}. ID: ${inc.id}`);
      console.log(`     Status: ${inc.status}`);
      console.log(`     Tech: ${inc.assignedTechId || 'unassigned'}`);
      console.log(`     Deleted: ${inc.deletedAt ? '✅ YES' : '❌ NO'}`);
      console.log(`     Created: ${inc.createdAt}`);
      if (inc.deletedAt) {
        console.log(`     Deleted At: ${inc.deletedAt}`);
      }
      console.log('');
    });
  } else {
    console.log('\n✅ Database is completely empty (0 incidents)');
  }
}

checkIncidents().catch(console.error);
