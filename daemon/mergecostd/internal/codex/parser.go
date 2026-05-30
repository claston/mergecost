package codex

import (
	"bufio"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type UsageEvent struct {
	ID                   string
	Source               string
	SourceFile           string
	SessionID            string
	DeveloperID          string
	Provider             string
	Tool                 string
	Model                string
	ModelSource          string
	ModelConfidence      string
	UsageStartedAt       string
	UsageEndedAt         string
	UsageDate            string
	RepoPath             string
	RepoName             string
	InputTokens          int64
	CachedInputTokens    int64
	OutputTokens         int64
	ReasoningOutputTokens int64
	TotalTokens          int64
	UsageConfidence      string
	ImportedAt           string
	CreatedAt            string
	LastEventOffset      int64
}

type tokenUsage struct {
	InputTokens           int64 `json:"input_tokens"`
	CachedInputTokens     int64 `json:"cached_input_tokens"`
	OutputTokens          int64 `json:"output_tokens"`
	ReasoningOutputTokens int64 `json:"reasoning_output_tokens"`
}

func ParseRolloutFile(path, developerID string, importedAt time.Time) (*UsageEvent, []string, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, nil, err
	}
	defer file.Close()

	var (
		offset          int64
		sessionID       string
		startedAt       string
		endedAt         string
		repoPath        string
		model           string
		lastTotal       tokenUsage
		foundTotalUsage bool
		warnings        []string
	)

	sc := bufio.NewScanner(file)
	for sc.Scan() {
		offset++
		line := strings.TrimSpace(sc.Text())
		if line == "" {
			continue
		}
		var raw map[string]any
		if err := json.Unmarshal([]byte(line), &raw); err != nil {
			warnings = append(warnings, "invalid_json_line")
			continue
		}
		typ, _ := raw["type"].(string)
		timestamp, _ := raw["timestamp"].(string)
		payload, _ := raw["payload"].(map[string]any)

		switch typ {
		case "session_meta":
			if v, ok := payload["id"].(string); ok && v != "" {
				sessionID = v
			}
			if v, ok := payload["timestamp"].(string); ok && v != "" {
				startedAt = v
			} else if timestamp != "" && startedAt == "" {
				startedAt = timestamp
			}
			if v, ok := payload["cwd"].(string); ok && v != "" {
				repoPath = v
			}
		case "turn_context":
			if v, ok := payload["model"].(string); ok && v != "" {
				model = v
			}
			if v, ok := payload["cwd"].(string); ok && v != "" {
				repoPath = v
			}
		case "event_msg":
			ptype, _ := payload["type"].(string)
			if ptype != "token_count" {
				continue
			}
			info, _ := payload["info"].(map[string]any)
			totalUsageRaw, _ := info["total_token_usage"].(map[string]any)
			if len(totalUsageRaw) == 0 {
				continue
			}
			lastTotal = tokenUsage{
				InputTokens:           toInt64(totalUsageRaw["input_tokens"]),
				CachedInputTokens:     toInt64(totalUsageRaw["cached_input_tokens"]),
				OutputTokens:          toInt64(totalUsageRaw["output_tokens"]),
				ReasoningOutputTokens: toInt64(totalUsageRaw["reasoning_output_tokens"]),
			}
			foundTotalUsage = true
			if timestamp != "" {
				endedAt = timestamp
			}
		}
	}
	if err := sc.Err(); err != nil {
		return nil, warnings, err
	}

	if !foundTotalUsage || startedAt == "" {
		return nil, warnings, nil
	}
	if sessionID == "" {
		sessionID = strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))
	}
	totalTokens := lastTotal.InputTokens + lastTotal.OutputTokens
	usageDate := startedAt
	if len(usageDate) >= 10 {
		usageDate = usageDate[:10]
	}

	now := importedAt.UTC().Format(time.RFC3339)
	ev := &UsageEvent{
		ID:                    "ule_" + sessionID + "_" + usageDate + "_" + filepath.Base(path),
		Source:                "codex",
		SourceFile:            path,
		SessionID:             sessionID,
		DeveloperID:           developerID,
		Provider:              "openai",
		Tool:                  "codex",
		Model:                 model,
		ModelSource:           pickModelSource(model),
		ModelConfidence:       pickModelConfidence(model),
		UsageStartedAt:        startedAt,
		UsageEndedAt:          endedAt,
		UsageDate:             usageDate,
		RepoPath:              repoPath,
		RepoName:              filepath.Base(repoPath),
		InputTokens:           lastTotal.InputTokens,
		CachedInputTokens:     lastTotal.CachedInputTokens,
		OutputTokens:          lastTotal.OutputTokens,
		ReasoningOutputTokens: lastTotal.ReasoningOutputTokens,
		TotalTokens:           totalTokens,
		UsageConfidence:       "high",
		ImportedAt:            now,
		CreatedAt:             now,
		LastEventOffset:       offset,
	}
	return ev, warnings, nil
}

func toInt64(v any) int64 {
	switch n := v.(type) {
	case float64:
		return int64(n)
	case int64:
		return n
	case int:
		return int64(n)
	default:
		return 0
	}
}

func pickModelSource(model string) string {
	if model == "" {
		return "unknown"
	}
	return "provider_log"
}

func pickModelConfidence(model string) string {
	if model == "" {
		return "unknown"
	}
	return "high"
}

