import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { join } from 'path';

const dbPath = join(process.cwd(), '.data', 'mad_crm.db');
const client = createClient({ url: `file:${dbPath}` });
const db = drizzle(client);

async function checkUser() {
  const email = 'jean.tremblay@madservices.pro';
  
  console.info(`\n🔍 Looking up user: ${email}\n`);
  
  const [usr] = await db
    .select()
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  
  if (!usr) {
    console.info('❌ User not found');
    return;
  }
  
  console.info('👤 User Details:');
  console.info('  ID:', usr.id);
  console.info('  Name:', usr.name);
  console.info('  Email:', usr.email);
  console.info('  Role:', usr.role);
  console.info('  Active:', usr.active);
  
  console.info('\n');
}

checkUser().catch(console.error);
