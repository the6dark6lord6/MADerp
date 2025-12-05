import { createClient } from '@libsql/client';
const c = createClient({ url: 'file:.data/mad_crm.db' });
const run = async () => {
  const res = await c.execute("select sql from sqlite_master where name='incident'");
  console.log(res);
};
run().catch(console.error);
