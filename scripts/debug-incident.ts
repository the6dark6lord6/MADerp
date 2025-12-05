/**
 * Debug script pour voir le stateContext d'un incident de test
 */

import { db } from '../lib/db';
import { incident } from '../db/schema';
import { eq } from 'drizzle-orm';

async function debugIncident() {
  // Prendre le premier incident de test
  const incidents = await db
    .select()
    .from(incident)
    .where(eq(incident.isTestData, true))
    .limit(1);
  
  if (incidents.length === 0) {
    console.log('❌ No test incidents found');
    return;
  }
  
  const inc = incidents[0];
  console.log('📋 Incident:', inc.id);
  console.log('   Client:', inc.clientCompany);
  console.log('   Status:', inc.status);
  console.log('\n🔍 stateContext type:', typeof inc.stateContext);
  console.log('   stateContext value:', inc.stateContext);
  
  if (typeof inc.stateContext === 'string') {
    console.log('\n⚠️  stateContext is a STRING, needs parsing');
    try {
      const parsed = JSON.parse(inc.stateContext);
      console.log('   Parsed:', parsed);
    } catch (e: any) {
      console.log('   ❌ Failed to parse:', e.message);
    }
  } else if (typeof inc.stateContext === 'object') {
    console.log('\n✅ stateContext is an OBJECT');
    console.log('   Keys:', Object.keys(inc.stateContext || {}));
  }
}

debugIncident()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌', err);
    process.exit(1);
  });
