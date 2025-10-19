-- ensure target database exists (works with psql via \gexec)
SELECT 'CREATE DATABASE chatdb'
WHERE NOT EXISTS (
  SELECT FROM pg_database WHERE datname = 'chatdb'
 )\gexec

-- switch to the target database (no-op if already connected)
\connect chatdb

-- create DB objects
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  login TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('text', 'file')),
  text_content TEXT,
  file_name TEXT,
  file_path TEXT,
  mime_type TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- index for fast pagination by created_at
CREATE INDEX IF NOT EXISTS messages_created_at_idx ON messages (created_at DESC);