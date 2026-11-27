import 'dotenv/config';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Client } from 'pg';

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DIRECT_URL or DATABASE_URL must be set to apply RLS policies.');
  }

  const sqlPath = path.join(__dirname, 'rls.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const isSupabase = connectionString.includes('supabase.');
  const cleanConn = isSupabase
    ? connectionString.replace(/([?&])sslmode=[^&]*(&|$)/g, (_, p1, p2) => (p2 === '&' ? p1 : ''))
    : connectionString;

  const client = new Client({
    connectionString: cleanConn,
    ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
  });
  await client.connect();

  try {
    await client.query(sql);
    console.log('Successfully applied Row Level Security (rls.sql) to all public tables.');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Failed to apply RLS:', err);
  process.exit(1);
});
