/**
 * Script pour créer une responsibility chain billing_pending
 * pour un incident complété
 * 
 * CONTEXTE (2025-11-20):
 * - Les incidents complétés n'avaient pas de responsibility_chain
 * - La console comptable ne les affichait donc pas dans la queue
 * - Ce script crée manuellement la chain pour l'incident complété existant
 * 
 * À FAIRE:
 * - Implémenter la création automatique dans le workflow de complétion
 * - Appeler depuis la state machine quand incident → completed
 * 
 * PATTERN CRITIQUE:
 * Pour les integer timestamps avec Drizzle, utiliser sql`${timestamp}`
 * Ne PAS passer directement un number, ça cause "value.getTime is not a function"
 */

import { db } from '../lib/db';
import { incident, responsibilityChain, user } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

async function createBillingChain() {
  console.log('🔍 Recherche des incidents complétés sans chain...\n');
  
  // Trouve un user accounting ou admin pour holder
  const accountingUsers = await db
    .select()
    .from(user)
    .limit(1); // Pour l'instant prend n'importe quel user
  
  if (accountingUsers.length === 0) {
    console.log('❌ Aucun user trouvé - impossible de créer chain');
    return;
  }
  
  const holderId = accountingUsers[0].id;
  console.log(`✅ Holder ID: ${holderId} (${accountingUsers[0].email})\n`);
  
  // Trouve l'incident complété
  const completedIncidents = await db
    .select()
    .from(incident)
    .where(eq(incident.status, 'completed'));
  
  if (completedIncidents.length === 0) {
    console.log('❌ Aucun incident complété trouvé');
    return;
  }
  
  console.log(`✅ ${completedIncidents.length} incident(s) complété(s) trouvé(s)\n`);
  
  for (const inc of completedIncidents) {
    console.log(`📋 Incident: ${inc.id}`);
    console.log(`   Client: ${inc.clientCompany}`);
    console.log(`   Completed: ${inc.completedAt}`);
    
    // Check si chain existe déjà
    const existingChain = await db
      .select()
      .from(responsibilityChain)
      .where(eq(responsibilityChain.incidentId, inc.id))
      .limit(1);
    
    if (existingChain.length > 0) {
      console.log(`   ⚠️  Chain existe déjà (stage: ${existingChain[0].stage})`);
      console.log('');
      continue;
    }
    
    // Crée la chain billing_pending
    const now = Math.floor(Date.now() / 1000);  // Unix timestamp en secondes
    const deadline = now + (24 * 60 * 60);      // 24h plus tard
    
    const chainId = nanoid();
    
    // IMPORTANT: Utiliser sql`${value}` pour les integer timestamps
    // Drizzle attend un template SQL, pas un number brut
    await db.insert(responsibilityChain).values({
      id: chainId,
      incidentId: inc.id,
      currentHolder: holderId,              // DOIT être un user.id valide (foreign key)
      currentHolderRole: 'accounting',      // Role du holder
      stage: 'billing_pending',             // Stage de facturation
      receivedAt: sql`${now}`,              // ⚠️ sql template requis
      expectedHandoffMinutes: 1440,         // SLA: 24 heures
      overdueAt: sql`${deadline}`,          // ⚠️ sql template requis
      isOverdue: false,                     // SQLite boolean = 0/1
    });
    
    console.log(`   ✅ Chain créée: ${chainId}`);
    console.log(`   📅 Deadline: ${new Date(deadline * 1000).toLocaleString()}`);
    console.log('');
  }
}

createBillingChain()
  .then(() => {
    console.log('✅ Done');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
