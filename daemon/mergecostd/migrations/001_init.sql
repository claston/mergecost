CREATE TABLE usage_events (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  source_file TEXT,
  session_id TEXT NOT NULL,
  developer_id TEXT,
  provider TEXT,
  tool TEXT,
  model TEXT,
  model_source TEXT,
  model_confidence TEXT,
  usage_started_at TEXT,
  usage_ended_at TEXT,
  usage_date TEXT,
  repo_path TEXT,
  repo_name TEXT,
  project TEXT,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  cached_input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  reasoning_output_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  usage_confidence TEXT,
  imported_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE import_checkpoints (
  source TEXT NOT NULL,
  source_file TEXT NOT NULL,
  file_size_bytes INTEGER,
  file_modified_at TEXT,
  last_event_offset INTEGER,
  last_total_tokens INTEGER,
  last_seen_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (source, source_file)
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE sync_queue (
  event_id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_usage_events_usage_date ON usage_events(usage_date);
CREATE INDEX idx_usage_events_repo_name ON usage_events(repo_name);
CREATE INDEX idx_usage_events_project ON usage_events(project);
CREATE INDEX idx_usage_events_model ON usage_events(model);
CREATE INDEX idx_usage_events_developer ON usage_events(developer_id);
