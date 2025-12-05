/**
 * Reset Database - Clean Start
 * 
 * Supprime TOUT sauf le super admin:
 * - Tous les incidents (test et réels)
 * - Toutes les interventions
 * - Tous les GPS points
 * - Toutes les factures
 * - Toutes les responsibilities
 * - Tous les feed entries
 * - Tous les events
 * - Tous les users (sauf super admin)
 * - Tous les service points
 * - Tous les intervention types
 * 
 * GARDE seulement:
 * - Super admin user + session + account
 * - Branch (si existant)
 */

import { db } from '../lib/db';
import { 
  incident, 
  incidentFeedEntry,
  incidentEvent,
  responsibilityChain,
  gpsTrackingPoint,
  geofenceEvent,
  geofence,
  punchClockEvent,
  invoice,
  billingSnoozeLog,
  faultDetermination,
  incidentProposal,
  user,
  session,
  account,
  servicePoint,
  interventionType,
  staffShift
} from '../db/schema';
import { sql, ne } from 'drizzle-orm';

async function resetDatabase() {
  console.log('\n🗑️  ========== RESET DATABASE - CLEAN START ==========\n');
  
  try {
    // 1. Trouver le super admin
    console.log('🔍 Step 1: Finding super admin...');
    const superAdmins = await db
      .select()
      .from(user)
      .where(sql`role = 'superadmin'`)
      .limit(1);
    
    if (superAdmins.length === 0) {
      console.error('❌ ERREUR: Aucun super admin trouvé!');
      console.log('   Créez d\'abord un super admin avec:');
      console.log('   npm exec tsx scripts/set-superadmin.ts');
      process.exit(1);
    }
    
    const superAdmin = superAdmins[0];
    console.log(`✅ Super admin trouvé: ${superAdmin.name} (${superAdmin.email})`);
    console.log(`   ID: ${superAdmin.id}`);
    
    // 2. Supprimer les incidents et tout ce qui y est lié
    console.log('\n🗑️  Step 2: Deleting all incidents and related data...');
    
    // Les foreign keys vont cascade delete automatiquement:
    // - incidentFeedEntry
    // - incidentEvent
    // - responsibilityChain
    // - gpsTrackingPoint
    // - punchClockEvent
    // - faultDetermination
    // - incidentProposal
    const incidentResult = await db.delete(incident);
    console.log(`   ✅ Deleted all incidents (cascade delete related tables)`);
    
    // 3. Supprimer les factures
    console.log('\n🗑️  Step 3: Deleting all invoices...');
    await db.delete(billingSnoozeLog);
    await db.delete(invoice);
    console.log(`   ✅ Deleted all invoices and related data`);
    
    // 4. Supprimer geofences et events
    console.log('\n🗑️  Step 4: Deleting geofences...');
    await db.delete(geofenceEvent);
    await db.delete(geofence);
    console.log(`   ✅ Deleted all geofences and events`);
    
    // 5. Supprimer service points
    console.log('\n🗑️  Step 5: Deleting service points...');
    await db.delete(servicePoint);
    console.log(`   ✅ Deleted all service points`);
    
    // 6. Supprimer intervention types
    console.log('\n🗑️  Step 6: Deleting intervention types...');
    await db.delete(interventionType);
    console.log(`   ✅ Deleted all intervention types`);
    
    // 7. Supprimer staff shifts
    console.log('\n🗑️  Step 7: Deleting staff shifts...');
    await db.delete(staffShift);
    console.log(`   ✅ Deleted all staff shifts`);
    
    // 8. Supprimer tous les users SAUF le super admin
    console.log('\n🗑️  Step 8: Deleting all users except super admin...');
    const deletedUsers = await db
      .delete(user)
      .where(ne(user.id, superAdmin.id));
    console.log(`   ✅ Deleted all users except super admin`);
    
    // 9. Supprimer les sessions qui ne sont pas au super admin
    console.log('\n🗑️  Step 9: Cleaning sessions...');
    await db
      .delete(session)
      .where(ne(session.userId, superAdmin.id));
    console.log(`   ✅ Cleaned sessions (kept super admin sessions)`);
    
    // 10. Supprimer les accounts qui ne sont pas au super admin
    console.log('\n🗑️  Step 10: Cleaning accounts...');
    await db
      .delete(account)
      .where(ne(account.userId, superAdmin.id));
    console.log(`   ✅ Cleaned accounts (kept super admin account)`);
    
    // Résumé
    console.log('\n✅ ========== RESET COMPLETE ==========\n');
    console.log('Database nettoyée avec succès!');
    console.log('');
    console.log('📊 Ce qui reste:');
    console.log(`   ✓ Super Admin: ${superAdmin.name} (${superAdmin.email})`);
    console.log(`   ✓ Branches (si existantes)`);
    console.log('');
    console.log('🗑️  Ce qui a été supprimé:');
    console.log('   ✓ Tous les incidents');
    console.log('   ✓ Tous les GPS points');
    console.log('   ✓ Toutes les factures');
    console.log('   ✓ Toutes les responsibilities');
    console.log('   ✓ Tous les feed entries');
    console.log('   ✓ Tous les events');
    console.log('   ✓ Tous les geofences');
    console.log('   ✓ Tous les service points');
    console.log('   ✓ Tous les intervention types');
    console.log('   ✓ Tous les users (sauf super admin)');
    console.log('');
    console.log('🚀 Prêt pour un nouveau départ!');
    console.log('');
    console.log('💡 Prochaines étapes:');
    console.log('   1. Créer les users nécessaires (tech, dispatcher, accounting)');
    console.log('   2. Créer les service points');
    console.log('   3. Créer les intervention types');
    console.log('   4. Prêt pour production!');
    console.log('');
    
  } catch (error) {
    console.error('\n❌ ERREUR lors du reset:', error);
    throw error;
  }
}

// Confirmation avant d'exécuter
console.log('⚠️  WARNING: Ce script va SUPPRIMER TOUTES LES DONNÉES!');
console.log('');
console.log('Seul le super admin sera conservé.');
console.log('Tous les incidents, factures, users, etc. seront supprimés.');
console.log('');
console.log('Appuyez sur Ctrl+C maintenant pour annuler.');
console.log('Ou attendez 5 secondes pour confirmer...');
console.log('');

// Attendre 5 secondes avant d'exécuter
setTimeout(() => {
  resetDatabase()
    .then(() => {
      console.log('✅ Reset terminé avec succès');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Reset échoué:', error);
      process.exit(1);
    });
}, 5000);
