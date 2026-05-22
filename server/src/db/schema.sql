-- Wanderly schema (SQLite)
-- Single-user prototype: there's exactly one row in `users` keyed by id = 'me'.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT,
  home_region   TEXT,        -- 'Middle East' | 'India' | 'Other'
  budget_tier   INTEGER,     -- 1=Budget, 2=Mid, 3=Luxury
  vibes         TEXT,        -- JSON array
  dark_mode     INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS preferences (
  user_id       TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data          TEXT NOT NULL, -- JSON blob
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trips (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  destination_id TEXT,
  start_date    TEXT,
  end_date      TEXT,
  itinerary     TEXT,        -- JSON array of days
  status        TEXT DEFAULT 'planning', -- planning | upcoming | completed
  budget        TEXT,        -- JSON budget breakdown
  rating        INTEGER,
  notes         TEXT,
  cover_image   TEXT,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS checklists (
  id            TEXT PRIMARY KEY,
  trip_id       TEXT REFERENCES trips(id) ON DELETE CASCADE,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  category      TEXT,        -- documents | packing | predeparture | cultural
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS checklist_items (
  id            TEXT PRIMARY KEY,
  checklist_id  TEXT NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
  label         TEXT NOT NULL,
  done          INTEGER DEFAULT 0,
  position      INTEGER DEFAULT 0,
  note          TEXT
);

CREATE TABLE IF NOT EXISTS memory_events (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type    TEXT NOT NULL,    -- swipe_right | swipe_left | saved | visited | planned | viewed
  destination_id TEXT,
  metadata      TEXT,             -- JSON
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id            TEXT PRIMARY KEY,
  trip_id       TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  category      TEXT NOT NULL,    -- food | transport | lodging | activities | shopping | other
  amount        REAL NOT NULL,
  currency      TEXT NOT NULL,
  label         TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_memory_events_user ON memory_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trips_user ON trips(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_checklists_trip ON checklists(trip_id);
CREATE INDEX IF NOT EXISTS idx_checklist_items_list ON checklist_items(checklist_id, position);
