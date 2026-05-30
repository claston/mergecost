package ledger

import (
	"database/sql"
	"fmt"
	"strings"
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
	RepoName              string `json:"repoName"`
	Model                 string `json:"model"`
	InputTokens           int64  `json:"inputTokens"`
	CachedInputTokens     int64  `json:"cachedInputTokens"`
	OutputTokens          int64  `json:"outputTokens"`
	ReasoningOutputTokens int64  `json:"reasoningOutputTokens"`
	TotalTokens           int64  `json:"totalTokens"`
	Sessions              int64  `json:"sessions"`
}

type UsageGroup struct {
	GroupValues           map[string]string `json:"groupValues"`
	InputTokens           int64             `json:"inputTokens"`
	CachedInputTokens     int64             `json:"cachedInputTokens"`
	OutputTokens          int64             `json:"outputTokens"`
	ReasoningOutputTokens int64             `json:"reasoningOutputTokens"`
	TotalTokens           int64             `json:"totalTokens"`
	Sessions              int64             `json:"sessions"`
}

type UsageTotals struct {
	InputTokens           int64 `json:"inputTokens"`
	CachedInputTokens     int64 `json:"cachedInputTokens"`
	OutputTokens          int64 `json:"outputTokens"`
	ReasoningOutputTokens int64 `json:"reasoningOutputTokens"`
	TotalTokens           int64 `json:"totalTokens"`
	Sessions              int64 `json:"sessions"`
}

var allowedGroupByColumns = map[string]string{
	"developer": "COALESCE(developer_id, 'unknown')",
	"repo":      "COALESCE(repo_name, 'unknown')",
	"project":   "COALESCE(project, 'unmapped')",
	"model":     "COALESCE(model, 'unknown')",
	"day":       "COALESCE(usage_date, 'unknown')",
	"provider":  "COALESCE(provider, 'unknown')",
	"tool":      "COALESCE(tool, 'unknown')",
}

func ParseGroupByParam(v string) []string {
	if strings.TrimSpace(v) == "" {
		return []string{"repo", "model"}
	}
	parts := strings.Split(v, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		k := strings.TrimSpace(strings.ToLower(p))
		if k == "" {
			continue
		}
		if _, ok := allowedGroupByColumns[k]; ok {
			out = append(out, k)
		}
	}
	if len(out) == 0 {
		return []string{"repo", "model"}
	}
	return out
}

func (s *Store) ReportToday(day string) (UsageTotals, []TodayGroup, error) {
	rows, err := s.DB.Query(`
SELECT COALESCE(repo_name, 'unknown') repo_name, COALESCE(model, 'unknown') model,
       SUM(input_tokens) input_tokens,
       SUM(cached_input_tokens) cached_input_tokens,
       SUM(output_tokens) output_tokens,
       SUM(reasoning_output_tokens) reasoning_output_tokens,
       SUM(total_tokens) total_tokens,
       COUNT(*) sessions
FROM usage_events
WHERE usage_date = ?
GROUP BY repo_name, model
ORDER BY total_tokens DESC`, day)
	if err != nil {
		return UsageTotals{}, nil, err
	}
	defer rows.Close()

	var groups []TodayGroup
	var totals UsageTotals
	for rows.Next() {
		var g TodayGroup
		if err := rows.Scan(
			&g.RepoName,
			&g.Model,
			&g.InputTokens,
			&g.CachedInputTokens,
			&g.OutputTokens,
			&g.ReasoningOutputTokens,
			&g.TotalTokens,
			&g.Sessions,
		); err != nil {
			return UsageTotals{}, nil, err
		}
		totals.InputTokens += g.InputTokens
		totals.CachedInputTokens += g.CachedInputTokens
		totals.OutputTokens += g.OutputTokens
		totals.ReasoningOutputTokens += g.ReasoningOutputTokens
		totals.TotalTokens += g.TotalTokens
		totals.Sessions += g.Sessions
		groups = append(groups, g)
	}
	return totals, groups, rows.Err()
}

func (s *Store) ReportUsage(from, to string, groupBy []string) (UsageTotals, []UsageGroup, error) {
	selectCols := make([]string, 0, len(groupBy))
	groupCols := make([]string, 0, len(groupBy))
	for _, key := range groupBy {
		col, ok := allowedGroupByColumns[key]
		if !ok {
			continue
		}
		selectCols = append(selectCols, fmt.Sprintf("%s AS %s", col, key))
		groupCols = append(groupCols, key)
	}
	if len(selectCols) == 0 {
		selectCols = append(selectCols, "COALESCE(repo_name, 'unknown') AS repo")
		groupCols = append(groupCols, "repo")
	}
	query := fmt.Sprintf(`
SELECT %s, SUM(total_tokens) AS total_tokens, COUNT(*) AS sessions
FROM usage_events
WHERE usage_date >= ? AND usage_date <= ?
GROUP BY %s
ORDER BY total_tokens DESC`, strings.Join(selectCols, ", "), strings.Join(groupCols, ", "))
	query = strings.Replace(query, "SUM(total_tokens) AS total_tokens, COUNT(*) AS sessions",
		`SUM(input_tokens) AS input_tokens,
       SUM(cached_input_tokens) AS cached_input_tokens,
       SUM(output_tokens) AS output_tokens,
       SUM(reasoning_output_tokens) AS reasoning_output_tokens,
       SUM(total_tokens) AS total_tokens,
       COUNT(*) AS sessions`, 1)
	rows, err := s.DB.Query(query, from, to)
	if err != nil {
		return UsageTotals{}, nil, err
	}
	defer rows.Close()

	var (
		totals UsageTotals
		groups []UsageGroup
	)
	for rows.Next() {
		valueHolders := make([]sql.NullString, len(groupCols))
		scanArgs := make([]any, 0, len(groupCols)+6)
		for i := range valueHolders {
			scanArgs = append(scanArgs, &valueHolders[i])
		}
		var gt UsageTotals
		scanArgs = append(
			scanArgs,
			&gt.InputTokens,
			&gt.CachedInputTokens,
			&gt.OutputTokens,
			&gt.ReasoningOutputTokens,
			&gt.TotalTokens,
			&gt.Sessions,
		)
		if err := rows.Scan(scanArgs...); err != nil {
			return UsageTotals{}, nil, err
		}
		groupValues := map[string]string{}
		for i, col := range groupCols {
			groupValues[col] = valueHolders[i].String
		}
		groups = append(groups, UsageGroup{
			GroupValues:           groupValues,
			InputTokens:           gt.InputTokens,
			CachedInputTokens:     gt.CachedInputTokens,
			OutputTokens:          gt.OutputTokens,
			ReasoningOutputTokens: gt.ReasoningOutputTokens,
			TotalTokens:           gt.TotalTokens,
			Sessions:              gt.Sessions,
		})
		totals.InputTokens += gt.InputTokens
		totals.CachedInputTokens += gt.CachedInputTokens
		totals.OutputTokens += gt.OutputTokens
		totals.ReasoningOutputTokens += gt.ReasoningOutputTokens
		totals.TotalTokens += gt.TotalTokens
		totals.Sessions += gt.Sessions
	}
	return totals, groups, rows.Err()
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

CREATE TABLE IF NOT EXISTS sync_queue (
  event_id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_usage_events_usage_date ON usage_events(usage_date);
CREATE INDEX IF NOT EXISTS idx_usage_events_repo_name ON usage_events(repo_name);
CREATE INDEX IF NOT EXISTS idx_usage_events_project ON usage_events(project);
CREATE INDEX IF NOT EXISTS idx_usage_events_model ON usage_events(model);
CREATE INDEX IF NOT EXISTS idx_usage_events_developer ON usage_events(developer_id);
`
