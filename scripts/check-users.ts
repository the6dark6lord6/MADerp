import { db } from '../lib/db';
import * as schema from '../db/schema';

async function checkUsers() {
  try {
    const users = await db.select().from(schema.user);
    console.log('✓ Users count:', users.length);
    
    if (users.length > 0) {
      console.log('\nUsers in database:');
      users.forEach(u => {
        console.log(`  - ${u.email} (${u.role})`);
      });
    } else {
      console.log('✓ No users in database (clean state)');
    }
  } catch (error) {
    console.error('Error:', error);
  }
  process.exit(0);
}

checkUsers();
