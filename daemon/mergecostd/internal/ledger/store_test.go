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

