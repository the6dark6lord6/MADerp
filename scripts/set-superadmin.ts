import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function setSuperadmin() {
  const email = 'david@madservices.pro';
  
  console.info(`🔐 Setting ${email} as superadmin...`);
  
  const result = await db
    .update(schema.user)
    .set({ role: 'superadmin' })
    .where(eq(schema.user.email, email));
  
  console.info('✅ Done! User is now superadmin.');
  
  // Verify
  const user = await db.query.user.findFirst({
    where: eq(schema.user.email, email)
  });
  
  if (user) {
    console.info(`\n📊 User details:`);
    console.info(`  Name: ${user.name}`);
    console.info(`  Email: ${user.email}`);
    console.info(`  Role: ${user.role}`);
  }
  
  client.close();
}

setSuperadmin().catch(console.error);
