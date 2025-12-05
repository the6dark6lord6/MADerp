/**
 * Fix CRITIQUE: Ajouter 'receivables' au enum currentHolderRole
 * 
 * PROBLÈME:
 * - API finalize utilise currentHolderRole: 'receivables'
 * - Mais 'receivables' n'existe PAS dans l'enum du schema
 * - Résultat: Erreur SQLite garantie
 * 
 * SOLUTION:
 * Ce script ne peut pas modifier directement le schema.
 * Il faut éditer manuellement db/schema.ts ligne 557:
 * 
 * AVANT:
 * currentHolderRole: text('current_holder_role', { 
 *   enum: ['dispatcher', 'tech', 'client', 'accounting', 'aviseur', 'admin'] 
 * }).notNull(),
 * 
 * APRÈS:
 * currentHolderRole: text('current_holder_role', { 
 *   enum: ['dispatcher', 'tech', 'client', 'accounting', 'receivables', 'aviseur', 'admin'] 
 * }).notNull(),
 * 
 * PUIS:
 * 1. npm run db:generate (générer migration)
 * 2. npm run db:push (appliquer migration)
 * 
 * ALTERNATIVE RAPIDE (sans migration):
 * Modifier API finalize pour utiliser 'accounting' au lieu de 'receivables'
 * et s'appuyer sur stage = 'client_payment_pending' pour distinguer
 */

import { db } from '../lib/db';
import { responsibilityChain } from '../db/schema';
import { eq } from 'drizzle-orm';

async function checkProblem() {
  console.log('\n🔍 Checking for receivables role usage...\n');

  // Check si des entries utilisent 'receivables' (devrait être 0 car erreur)
  const withReceivables = await db
    .select()
    .from(responsibilityChain)
    .where(eq(responsibilityChain.currentHolderRole, 'receivables' as any));

  console.log(`Found ${withReceivables.length} responsibility chains with role 'receivables'`);

  if (withReceivables.length > 0) {
    console.log('\n⚠️ WARNING: Ces entries existent mais ne devraient pas (erreur SQL ignorée?)');
    console.log(withReceivables);
  } else {
    console.log('✅ Aucune entry avec receivables (normal, le INSERT échoue)');
  }

  // Check si des entries sont en stage client_payment_pending
  const inPaymentPending = await db
    .select()
    .from(responsibilityChain)
    .where(eq(responsibilityChain.stage, 'client_payment_pending'));

  console.log(`\nFound ${inPaymentPending.length} chains in 'client_payment_pending' stage`);

  if (inPaymentPending.length > 0) {
    console.log('\nEntries trouvées:');
    inPaymentPending.forEach(entry => {
      console.log(`  - Incident ${entry.incidentId}: holder=${entry.currentHolder}, role=${entry.currentHolderRole}`);
    });
  }

  console.log('\n📋 ACTIONS REQUISES:\n');
  console.log('1. Éditer db/schema.ts ligne ~557');
  console.log('2. Ajouter "receivables" dans enum currentHolderRole');
  console.log('3. npm run db:generate');
  console.log('4. npm run db:push');
  console.log('\nOU (alternative rapide):');
  console.log('1. Éditer app/api/accounting/invoice/finalize/route.ts ligne 160');
  console.log('2. Changer currentHolderRole: "receivables" → "accounting"');
  console.log('3. Utiliser stage "client_payment_pending" pour distinguer');
  console.log('\n');
}

checkProblem()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
