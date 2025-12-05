/**
 * Créer Tech de Test via Better Auth
 * 
 * Utilise Better Auth API pour créer un tech avec password hashé correctement
 */

import { auth } from '../lib/auth';

async function createTestTech() {
  console.info('👤 Création d\'un tech de test...\n');

  try {
    // Créer via Better Auth signUp API
    const result = await auth.api.signUpEmail({
      body: {
        email: 'jean.tremblay@madservices.pro',
        password: 'password123',
        name: 'Jean Tremblay',
      },
    });

    if (result) {
      console.info('✅ Tech créé avec succès!');
      console.info('   Email: jean.tremblay@madservices.pro');
      console.info('   Nom: Jean Tremblay');
      console.info('   Password: password123');
      console.info('   Rôle: tech (par défaut)\n');
      
      console.info('💡 Vous pouvez maintenant:');
      console.info('   1. Login: http://localhost:3001/login');
      console.info('   2. Email: jean.tremblay@madservices.pro');
      console.info('   3. Password: password123\n');
      
      console.info('🔧 Créer incident test:');
      console.info('   npx tsx scripts/create-test-incident.ts\n');
    }

  } catch (error: any) {
    console.error('❌ Erreur:', error.message || error);
    
    if (error.message?.includes('UNIQUE')) {
      console.info('\n💡 Cet utilisateur existe déjà!');
      console.info('   Utilisez: npx tsx scripts/list-users.ts');
      console.info('   Ou supprimez: npx tsx scripts/clear-users.ts\n');
    }
  }
}

createTestTech()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
