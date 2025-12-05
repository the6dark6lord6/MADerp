import { createClient } from '@libsql/client';

const client = createClient({ url: 'file:.data/mad_crm.db' });

async function checkConstraints() {
  const result = await client.execute('PRAGMA table_info(media_asset)');
  
  console.log('📊 media_asset constraints:\n');
  result.rows.forEach((col: any) => {
    const name = col[1];
    const type = col[2];
    const notNull = col[3] ? ' NOT NULL' : '';
    const defaultVal = col[4] ? ` DEFAULT ${col[4]}` : '';
    console.log(`  ${name}: ${type}${notNull}${defaultVal}`);
  });
  
  client.close();
}

checkConstraints();
