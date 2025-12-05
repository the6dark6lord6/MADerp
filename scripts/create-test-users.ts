/**
 * Create test users via Better Auth signup
 * This ensures passwords are properly hashed
 */

import { auth } from '../lib/auth';

const testUsers = [
  {
    name: 'Jean Tremblay',
    email: 'jean.tremblay@madservices.ca',
    password: 'password123',
    role: 'tech',
    phone: '(450) 555-1001',
  },
  {
    name: 'Marie Côté',
    email: 'marie.cote@madservices.ca',
    password: 'password123',
    role: 'tech',
    phone: '(450) 555-1002',
  },
  {
    name: 'Pierre Dubois',
    email: 'pierre.dubois@madservices.ca',
    password: 'password123',
    role: 'dispatcher',
    phone: '(450) 555-2001',
  },
  {
    name: 'Sophie Gagnon',
    email: 'sophie.gagnon@madservices.ca',
    password: 'password123',
    role: 'admin',
    phone: '(450) 555-3001',
  },
];

async function createUsers() {
  console.info('🔐 Creating test users with Better Auth...');

  for (const userData of testUsers) {
    try {
      // Use Better Auth's signup which handles password hashing correctly
      const result = await auth.api.signUpEmail({
        body: {
          name: userData.name,
          email: userData.email,
          password: userData.password,
        },
      });

      console.info(`✓ Created user: ${userData.email}`);
    } catch (error: any) {
      if (error.message?.includes('already exists')) {
        console.info(`⚠ User already exists: ${userData.email}`);
      } else {
        console.error(`✗ Failed to create ${userData.email}:`, error.message);
      }
    }
  }

  console.info('\n✅ User creation completed!');
  console.info('\n🔐 Login credentials:');
  testUsers.forEach(u => {
    console.info(`  ${u.role}: ${u.email} / password123`);
  });
}

createUsers()
  .catch((e) => {
    console.error('❌ User creation failed:', e);
    process.exit(1);
  });
