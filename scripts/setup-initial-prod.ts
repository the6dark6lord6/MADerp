/**
 * Setup Initial Production
 * 
 * Crée les données de base nécessaires pour production:
 * - Users essentiels (1 tech, 1 dispatcher, 1 accounting)
 * - Service points MAD Services
 * - Intervention types de base
 * 
 * À exécuter APRÈS reset-database-clean.ts
 */

import { db } from '../lib/db';
import { user, servicePoint, interventionType, branch } from '../db/schema';
import { nanoid } from 'nanoid';
import { hash } from 'bcryptjs';
import { eq } from 'drizzle-orm';

async function setupInitial() {
  console.log('\n🚀 ========== SETUP INITIAL PRODUCTION ==========\n');
  
  try {
    // 1. Vérifier/créer branch
    console.log('🏢 Step 1: Setting up branch...');
    let branches = await db.select().from(branch).limit(1);
    let mainBranch;
    
    if (branches.length === 0) {
      console.log('   Creating default branch...');
      mainBranch = {
        id: nanoid(),
        name: 'MAD Services - Rouyn-Noranda',
        slug: 'rouyn-noranda',
        timezone: 'America/Montreal',
        territory: 'Abitibi-Témiscamingue',
        notes: 'Succursale principale',
      };
      await db.insert(branch).values(mainBranch);
      console.log(`   ✅ Branch créée: ${mainBranch.name}`);
    } else {
      mainBranch = branches[0];
      console.log(`   ✅ Branch existante: ${mainBranch.name}`);
    }
    
    // 2. Créer users essentiels
    console.log('\n👥 Step 2: Creating essential users...');
    
    const defaultPassword = 'password123'; // À CHANGER EN PROD!
    const hashedPassword = await hash(defaultPassword, 10);
    
    // Tech
    const techId = nanoid();
    await db.insert(user).values({
      id: techId,
      name: 'Tech Principal',
      email: 'tech@madservices.ca',
      emailVerified: true,
      role: 'tech',
      phone: '819-555-0001',
      branchId: mainBranch.id,
      active: true,
      banned: false,
    });
    console.log('   ✅ Tech créé: tech@madservices.ca');
    
    // Dispatcher
    const dispatcherId = nanoid();
    await db.insert(user).values({
      id: dispatcherId,
      name: 'Répartiteur Principal',
      email: 'dispatch@madservices.ca',
      emailVerified: true,
      role: 'dispatcher',
      phone: '819-555-0002',
      branchId: mainBranch.id,
      active: true,
      banned: false,
    });
    console.log('   ✅ Dispatcher créé: dispatch@madservices.ca');
    
    // Accounting
    const accountingId = nanoid();
    await db.insert(user).values({
      id: accountingId,
      name: 'Comptable Principal',
      email: 'accounting@madservices.ca',
      emailVerified: true,
      role: 'accounting',
      phone: '819-555-0003',
      branchId: mainBranch.id,
      active: true,
      banned: false,
    });
    console.log('   ✅ Comptable créé: accounting@madservices.ca');
    
    // 3. Créer service points
    console.log('\n📍 Step 3: Creating service points...');
    
    // Point 1: Garage principal Rouyn-Noranda
    await db.insert(servicePoint).values({
      id: nanoid(),
      name: 'Garage MAD Services - Rouyn',
      address: '123 Rue Principale, Rouyn-Noranda, QC',
      lat: 48.2369,
      lng: -79.0225,
      branchId: mainBranch.id,
      geofenceRadiusMeters: 250,
      active: true,
    });
    console.log('   ✅ Service point créé: Garage Rouyn');
    
    // Point 2: Dépôt Val-d'Or (exemple)
    await db.insert(servicePoint).values({
      id: nanoid(),
      name: 'Dépôt MAD Services - Val-d\'Or',
      address: '456 Route 117, Val-d\'Or, QC',
      lat: 48.0975,
      lng: -77.7828,
      branchId: mainBranch.id,
      geofenceRadiusMeters: 250,
      active: true,
    });
    console.log('   ✅ Service point créé: Dépôt Val-d\'Or');
    
    // 4. Créer intervention types
    console.log('\n🔧 Step 4: Creating intervention types...');
    
    const types = [
      {
        name: 'Réparation Hydraulique',
      },
      {
        name: 'Réparation Électrique',
      },
      {
        name: 'Entretien Préventif',
      },
      {
        name: 'Diagnostic Complexe',
      },
      {
        name: 'Réparation Urgente',
      },
    ];
    
    for (const type of types) {
      await db.insert(interventionType).values({
        id: nanoid(),
        name: type.name,
        active: true,
      });
      console.log(`   ✅ Type créé: ${type.name}`);
    }
    
    // Résumé
    console.log('\n✅ ========== SETUP COMPLETE ==========\n');
    console.log('Configuration initiale terminée!');
    console.log('');
    console.log('👥 Users créés:');
    console.log('   • tech@madservices.ca (Tech)');
    console.log('   • dispatch@madservices.ca (Dispatcher)');
    console.log('   • accounting@madservices.ca (Comptable)');
    console.log(`   • Mot de passe: ${defaultPassword}`);
    console.log('   ⚠️  CHANGEZ CES MOTS DE PASSE EN PRODUCTION!');
    console.log('');
    console.log('📍 Service Points:');
    console.log('   • Garage MAD Services - Rouyn');
    console.log('   • Dépôt MAD Services - Val-d\'Or');
    console.log('');
    console.log('🔧 Intervention Types:');
    console.log('   • 5 types de base créés');
    console.log('');
    console.log('🚀 Prêt pour production!');
    console.log('');
    console.log('💡 Prochaines étapes:');
    console.log('   1. Changer les mots de passe des users');
    console.log('   2. Ajuster les service points (coordonnées réelles)');
    console.log('   3. Ajouter types d\'intervention spécifiques');
    console.log('   4. Configurer QuickBooks OAuth');
    console.log('');
    
  } catch (error) {
    console.error('\n❌ ERREUR lors du setup:', error);
    throw error;
  }
}

setupInitial()
  .then(() => {
    console.log('✅ Setup terminé avec succès');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Setup échoué:', error);
    process.exit(1);
  });
