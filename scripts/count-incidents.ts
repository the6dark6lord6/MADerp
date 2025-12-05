import { db } from '@/lib/db';
import { incident } from '@/db/schema';

async function count() {
  const incidents = await db.select().from(incident);
  console.log('\n📊 Total incidents:', incidents.length);
  
  if (incidents.length > 0) {
    console.log('\n📋 Liste:');
    incidents.forEach((inc, i) => {
      console.log(`  ${i+1}. ${inc.id} - ${inc.clientCompany} (${inc.status})`);
    });
  }
  
  process.exit();
}

count();
