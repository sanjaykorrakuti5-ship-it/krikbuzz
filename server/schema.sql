CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan','admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  team_a TEXT NOT NULL,
  team_b TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS balls (
  id SERIAL PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id),
  seq INTEGER NOT NULL,
  innings INTEGER NOT NULL,
  over INTEGER NOT NULL,
  ball_in_over INTEGER NOT NULL,
  batter TEXT NOT NULL,
  bowler TEXT NOT NULL,
  runs INTEGER NOT NULL DEFAULT 0,
  extra_type TEXT,
  extra_runs INTEGER NOT NULL DEFAULT 0,
  is_legal BOOLEAN NOT NULL DEFAULT true,
  is_wicket BOOLEAN NOT NULL DEFAULT false,
  commentary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (match_id, seq)
);

CREATE TABLE IF NOT EXISTS predictions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  match_id TEXT NOT NULL REFERENCES matches(id),
  innings INTEGER NOT NULL,
  over INTEGER NOT NULL,
  bucket TEXT NOT NULL CHECK (bucket IN ('0-5','6-10','11+')),
  points INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, match_id, innings, over)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_balls_match_seq ON balls(match_id, seq);