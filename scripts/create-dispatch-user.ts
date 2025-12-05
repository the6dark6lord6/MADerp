/**
 * Create a dispatcher account with Better Auth so the password is hashed properly.
 */

import { eq } from 'drizzle-orm';
import { auth } from '../lib/auth';
import { db } from '../lib/db';
import { user } from '../db/schema';

const profile = {
  name: 'David Chasse',
  email: 'david.chasse@madservices.ca',
  password: 'dispatch',
  phone: '(450) 555-2010',
};

async function ensureDispatcherUser() {
  console.info(`\n?? Creating dispatcher user for ${profile.name}...`);

  const existing = await db.query.user.findFirst({
    where: eq(user.email, profile.email),
  });

  if (existing) {
    console.info('⚠️  User already exists, skipping signup.');
  } else {
    await auth.api.signUpEmail({
      body: {
        name: profile.name,
        email: profile.email,
        password: profile.password,
      },
    });
    console.info('✅ Account created via Better Auth.');
  }

  await db
    .update(user)
    .set({
      role: 'dispatcher',
      phone: profile.phone,
      active: true,
    })
    .where(eq(user.email, profile.email));

  const updated = await db.query.user.findFirst({
    columns: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      active: true,
    },
    where: eq(user.email, profile.email),
  });

  console.info('\n👤 Dispatcher credentials ready:');
  console.info(`  Name : ${updated?.name}`);
  console.info(`  Email: ${updated?.email}`);
  console.info(`  Role : ${updated?.role}`);
  console.info('  Password: dispatch');
  console.info('\nConnect via /login with the above credentials.');
}

ensureDispatcherUser().catch((error) => {
  console.error('❌ Failed to create dispatcher user:', error);
  process.exit(1);
});

