package ledger

import (
	"testing"
	"time"

	"mergecost/daemon/mergecostd/internal/codex"
	"mergecost/daemon/mergecostd/internal/db"
)

func TestInsertUsageEventDeduplicatesByID(t *testing.T) {
	conn, err := db.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	store := &Store{DB: conn}
	if err := store.InitSchema(); err != nil {
		t.Fatal(err)
	}

	ev := &codex.UsageEvent{
		ID: "same", Source: "codex", SessionID: "s1", UsageStartedAt: "2026-05-29T10:00:00Z",
		UsageDate: "2026-05-29", InputTokens: 10, OutputTokens: 3, TotalTokens: 13,
		ImportedAt: time.Now().UTC().Format(time.RFC3339), CreatedAt: time.Now().UTC().Format(time.RFC3339),
	}
	inserted, err := store.InsertUsageEvent(ev)
	if err != nil || !inserted {
		t.Fatalf("first insert should succeed inserted=true err=%v", err)
	}
	inserted, err = store.InsertUsageEvent(ev)
	if err != nil {
		t.Fatal(err)
	}
	if inserted {
		t.Fatal("second insert should dedupe (inserted=false)")
	}
}

func TestCheckpointUpsert(t *testing.T) {
	conn, err := db.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	store := &Store{DB: conn}
	if err := store.InitSchema(); err != nil {
		t.Fatal(err)
	}
	if err := store.UpsertCheckpoint("codex", "file1", 10, time.Now(), 3, 100); err != nil {
		t.Fatal(err)
	}
	if err := store.UpsertCheckpoint("codex", "file1", 20, time.Now(), 4, 120); err != nil {
		t.Fatal(err)
	}
}

func TestReportUsageGrouped(t *testing.T) {
	conn, err := db.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	store := &Store{DB: conn}
	if err := store.InitSchema(); err != nil {
		t.Fatal(err)
	}

	now := time.Now().UTC().Format(time.RFC3339)
	events := []*codex.UsageEvent{
		{
			ID: "e1", Source: "codex", SessionID: "s1", UsageStartedAt: "2026-05-29T10:00:00Z",
			UsageDate: "2026-05-29", RepoName: "mergecost", Model: "gpt-5.3-codex",
			InputTokens: 10, OutputTokens: 20, TotalTokens: 30, ImportedAt: now, CreatedAt: now,
		},
		{
			ID: "e2", Source: "codex", SessionID: "s2", UsageStartedAt: "2026-05-29T11:00:00Z",
			UsageDate: "2026-05-29", RepoName: "mergecost", Model: "gpt-5.5",
			InputTokens: 15, OutputTokens: 10, TotalTokens: 25, ImportedAt: now, CreatedAt: now,
		},
	}
	for _, ev := range events {
		if _, err := store.InsertUsageEvent(ev); err != nil {
			t.Fatal(err)
		}
	}

	total, groups, err := store.ReportUsage("2026-05-29", "2026-05-29", []string{"repo", "model"})
	if err != nil {
		t.Fatal(err)
	}
	if total != 55 {
		t.Fatalf("expected total 55, got %d", total)
	}
	if len(groups) != 2 {
		t.Fatalf("expected 2 groups, got %d", len(groups))
	}
}
