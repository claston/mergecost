package codex

import (
	"path/filepath"
	"testing"
	"time"
)

func TestParseRolloutFile(t *testing.T) {
	path := filepath.Join("..", "..", "testdata", "rollout-sample.jsonl")
	ev, warnings, err := ParseRolloutFile(path, "erica", time.Date(2026, 5, 29, 0, 0, 0, 0, time.UTC))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if ev == nil {
		t.Fatal("expected event, got nil")
	}
	if len(warnings) != 0 {
		t.Fatalf("unexpected warnings: %v", warnings)
	}
	if ev.SessionID != "sess_123" {
		t.Fatalf("unexpected session id: %s", ev.SessionID)
	}
	if ev.Model != "gpt-5.3-codex" {
		t.Fatalf("unexpected model: %s", ev.Model)
	}
	if ev.TotalTokens != 1200 {
		t.Fatalf("expected total tokens 1200, got %d", ev.TotalTokens)
	}
}
