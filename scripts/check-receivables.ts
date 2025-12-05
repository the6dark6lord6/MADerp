/**
 * Script de diagnostic: Vérifier les receivables dans la DB
 */

import { db } from '@/lib/db';
import { incident, responsibilityChain, invoice } from '@/db/schema';
import { eq } from 'drizzle-orm';

async function checkReceivables() {
  console.log('🔍 Diagnostic Recevables\n');
  console.log('='.repeat(60));
  console.log('\n');

  // 1. Check responsibility chains avec stage client_payment_pending
  console.log('1️⃣  Responsibility Chains (client_payment_pending):');
  const chains = await db
    .select()
    .from(responsibilityChain)
    .where(eq(responsibilityChain.stage, 'client_payment_pending'));

  console.log(`   Trouvé: ${chains.length} incidents\n`);

  if (chains.length > 0) {
    for (const chain of chains) {
      console.log(`   - Incident: ${chain.incidentId}`);
      console.log(`     Stage: ${chain.stage}`);
      console.log(`     Holder: ${chain.currentHolderRole}`);
      console.log(`     Overdue: ${chain.isOverdue ? '❌ OUI' : '✅ Non'}`);
      console.log('');
    }
  } else {
    console.log('   ⚠️  Aucun incident avec stage "client_payment_pending"\n');
  }

  console.log('─'.repeat(60));
  console.log('\n');

  // 2. Check invoices générées
  console.log('2️⃣  Factures (invoices):');
  const invoices = await db.select().from(invoice);

  console.log(`   Trouvé: ${invoices.length} factures\n`);

  if (invoices.length > 0) {
    for (const inv of invoices) {
      console.log(`   - Invoice: ${inv.invoiceNumber}`);
      console.log(`     Incident: ${inv.incidentId}`);
      console.log(`     Status: ${inv.status}`);
      console.log(`     Total: ${(inv.totalCents / 100).toFixed(2)} $`);
      console.log(`     Créée: ${new Date(inv.createdAt).toLocaleString()}`);
      console.log(`     Payée: ${inv.paidAt ? new Date(inv.paidAt).toLocaleString() : '❌ Non'}`);
      console.log('');
    }
  } else {
    console.log('   ⚠️  Aucune facture générée\n');
  }

  console.log('─'.repeat(60));
  console.log('\n');

  // 3. Check incidents avec status completed
  console.log('3️⃣  Incidents (status completed):');
  const completedIncidents = await db
    .select()
    .from(incident)
    .where(eq(incident.status, 'completed'));

  console.log(`   Trouvé: ${completedIncidents.length} incidents complétés\n`);

  if (completedIncidents.length > 0) {
    for (const inc of completedIncidents.slice(0, 5)) {
      // Max 5
      console.log(`   - Incident: ${inc.id}`);
      console.log(`     Client: ${inc.clientCompany}`);
      console.log(`     Status: ${inc.status}`);

      // Check si a une facture
      const inv = await db
        .select()
        .from(invoice)
        .where(eq(invoice.incidentId, inc.id))
        .limit(1);

      if (inv.length > 0) {
        console.log(`     Facture: ✅ ${inv[0].invoiceNumber}`);
      } else {
        console.log(`     Facture: ❌ Pas générée`);
      }

      // Check responsibility chain
      const chain = await db
        .select()
        .from(responsibilityChain)
        .where(eq(responsibilityChain.incidentId, inc.id))
        .limit(1);

      if (chain.length > 0) {
        console.log(`     Stage: ${chain[0].stage}`);
        console.log(`     Holder: ${chain[0].currentHolderRole}`);
      }

      console.log('');
    }

    if (completedIncidents.length > 5) {
      console.log(`   ... et ${completedIncidents.length - 5} autres\n`);
    }
  } else {
    console.log('   ⚠️  Aucun incident complété\n');
  }

  console.log('─'.repeat(60));
  console.log('\n');

  // 4. Diagnostic
  console.log('📊 DIAGNOSTIC:\n');

  if (chains.length === 0 && invoices.length === 0) {
    console.log('   ⚠️  Aucune facture générée ni recevable en attente');
    console.log('   💡 Action: Compléter un incident et générer une facture\n');
    console.log('   Étapes:');
    console.log('   1. Login tech → Compléter une intervention');
    console.log('   2. Login comptable → Onglet Facturation');
    console.log('   3. Générer facture (Wizard 4 étapes)');
    console.log('   4. Onglet Recevables → La facture devrait apparaître\n');
  } else if (chains.length > 0 && invoices.length > 0) {
    console.log('   ✅ Factures et recevables trouvés!');
    console.log('   💡 Si onglet vide, vérifier:');
    console.log('   - API /api/accounting/queue retourne bien stage');
    console.log('   - Hook useBillingQueue filtre correctement');
    console.log('   - Console browser pour erreurs JS\n');
  } else if (invoices.length > 0 && chains.length === 0) {
    console.log('   ⚠️  Factures générées mais pas de stage client_payment_pending');
    console.log('   💡 Problème: Transition Hot Potato pas effectuée');
    console.log('   Vérifier: API /api/accounting/invoice/finalize ligne ~160\n');
  }

  console.log('='.repeat(60));
  console.log('\n');
}

checkReceivables()
  .then(() => {
    console.log('✅ Diagnostic complet\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erreur:', error);
    process.exit(1);
  });
