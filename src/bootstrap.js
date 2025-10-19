const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { URL } = require('url');

function buildAdminConnectionString(databaseUrl) {
  const url = new URL(databaseUrl);
  // connect to the default 'postgres' DB to manage databases
  url.pathname = '/postgres';
  return url.toString();
}

async function ensureDatabaseExists(databaseUrl) {
  const originalUrl = new URL(databaseUrl);
  const dbName = originalUrl.pathname.replace(/^\//, '');

  const adminConnStr = buildAdminConnectionString(databaseUrl);
  const adminClient = new Client({ connectionString: adminConnStr });
  await adminClient.connect();
  try {
    const existsRes = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (existsRes.rowCount === 0) {
      // quote identifier to be safe with unusual names
      await adminClient.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
    }
  } finally {
    await adminClient.end();
  }
}

function loadSchemaSql() {
  const filePath = path.join(process.cwd(), 'migrations', 'init.sql');
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  // Drop any psql meta-commands and preamble; keep from the first CREATE TABLE onward
  const startIdx = raw.search(/\bCREATE\s+TABLE\b/i);
  const trimmed = startIdx >= 0 ? raw.slice(startIdx) : raw;
  const withoutPsqlMeta = trimmed
    .split('\n')
    .filter(line => !line.trim().startsWith('\\'))
    .join('\n');
  return withoutPsqlMeta.trim();
}

async function runMigrations(databaseUrl) {
  const schemaSql = loadSchemaSql();
  if (!schemaSql) return; // nothing to do
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query(schemaSql);
  } finally {
    await client.end();
  }
}

async function bootstrapDatabase(databaseUrl) {
  await ensureDatabaseExists(databaseUrl);
  await runMigrations(databaseUrl);
}

module.exports = { bootstrapDatabase };


