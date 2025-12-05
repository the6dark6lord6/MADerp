import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema';
import * as bcrypt from 'bcryptjs';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function resetPassword() {
  const email = 'davidchasse@madservices.pro';
  const newPassword = 'MADSuper2024!';
  
  console.info(`🔐 Resetting password for ${email}...`);
  
  // Hash the new password
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  
  // Find the user
  const user = await db.query.user.findFirst({
    where: eq(schema.user.email, email)
  });
  
  if (!user) {
    console.error('❌ User not found!');
    client.close();
    return;
  }
  
  // Update the account password
  await db
    .update(schema.account)
    .set({ password: hashedPassword })
    .where(eq(schema.account.userId, user.id));
  
  console.info('✅ Password reset successfully!');
  console.info(`\n📧 Email: ${email}`);
  console.info(`🔑 New password: ${newPassword}`);
  console.info('\n⚠️  Change this password after login!');
  
  client.close();
}

resetPassword().catch(console.error);
