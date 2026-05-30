package ledger

import (
	"database/sql"
	"time"

	"mergecost/daemon/mergecostd/internal/codex"
)

type Store struct {
	DB *sql.DB
}

func (s *Store) InitSchema() error {
	_, err := s.DB.Exec(schemaSQL)
	return err
}

func (s *Store) InsertUsageEvent(ev *codex.UsageEvent) (inserted bool, err error) {
	res, err := s.DB.Exec(`
INSERT OR IGNORE INTO usage_events (
  id, source, source_file, session_id, developer_id, provider, tool, model, model_source, model_confidence,
  usage_started_at, usage_ended_at, usage_date, repo_path, repo_name, input_tokens, cached_input_tokens,
  output_tokens, reasoning_output_tokens, total_tokens, usage_confidence, imported_at, created_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		ev.ID, ev.Source, ev.SourceFile, ev.SessionID, ev.DeveloperID, ev.Provider, ev.Tool, ev.Model, ev.ModelSource, ev.ModelConfidence,
		ev.UsageStartedAt, ev.UsageEndedAt, ev.UsageDate, ev.RepoPath, ev.RepoName, ev.InputTokens, ev.CachedInputTokens,
		ev.OutputTokens, ev.ReasoningOutputTokens, ev.TotalTokens, ev.UsageConfidence, ev.ImportedAt, ev.CreatedAt,
	)
	if err != nil {
		return false, err
	}
	rows, err := res.RowsAffected()
	if err != nil {
		return false, err
	}
	return rows > 0, nil
}

func (s *Store) UpsertCheckpoint(source, sourceFile string, fileSize int64, modTime time.Time, lastOffset, lastTotalTokens int64) error {
	_, err := s.DB.Exec(`
INSERT INTO import_checkpoints (
  source, source_file, file_size_bytes, file_modified_at, last_event_offset, last_total_tokens, last_seen_at, updated_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(source, source_file) DO UPDATE SET
  file_size_bytes=excluded.file_size_bytes,
  file_modified_at=excluded.file_modified_at,
  last_event_offset=excluded.last_event_offset,
  last_total_tokens=excluded.last_total_tokens,
  last_seen_at=excluded.last_seen_at,
  updated_at=excluded.updated_at`,
		source, sourceFile, fileSize, modTime.UTC().Format(time.RFC3339), lastOffset, lastTotalTokens, time.Now().UTC().Format(time.RFC3339), time.Now().UTC().Format(time.RFC3339),
	)
	return err
}

type TodayGroup struct {
	RepoName    string `json:"repoName"`
	Model       string `json:"model"`
	TotalTokens int64  `json:"totalTokens"`
	Sessions    int64  `json:"sessions"`
}

func (s *Store) ReportToday(day string) (int64, []TodayGroup, error) {
	rows, err := s.DB.Query(`
SELECT COALESCE(repo_name, 'unknown') repo_name, COALESCE(model, 'unknown') model,
       SUM(total_tokens) total_tokens, COUNT(*) sessions
FROM usage_events
WHERE usage_date = ?
GROUP BY repo_name, model
ORDER BY total_tokens DESC`, day)
	if err != nil {
		return 0, nil, err
	}
	defer rows.Close()

	var groups []TodayGroup
	var total int64
	for rows.Next() {
		var g TodayGroup
		if err := rows.Scan(&g.RepoName, &g.Model, &g.TotalTokens, &g.Sessions); err != nil {
			return 0, nil, err
		}
		total += g.TotalTokens
		groups = append(groups, g)
	}
	return total, groups, rows.Err()
}

const schemaSQL = `
CREATE TABLE IF NOT EXISTS usage_events (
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

CREATE TABLE IF NOT EXISTS import_checkpoints (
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

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_usage_events_usage_date ON usage_events(usage_date);
CREATE INDEX IF NOT EXISTS idx_usage_events_repo_name ON usage_events(repo_name);
CREATE INDEX IF NOT EXISTS idx_usage_events_project ON usage_events(project);
CREATE INDEX IF NOT EXISTS idx_usage_events_model ON usage_events(model);
CREATE INDEX IF NOT EXISTS idx_usage_events_developer ON usage_events(developer_id);
`

