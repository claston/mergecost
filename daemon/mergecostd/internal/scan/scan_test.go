package scan

import (
	"os"
	"path/filepath"
	"testing"
	"time"

	"mergecost/daemon/mergecostd/internal/db"
	"mergecost/daemon/mergecostd/internal/ledger"
)

func TestRunScanNow(t *testing.T) {
	conn, err := db.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	store := &ledger.Store{DB: conn}
	if err := store.InitSchema(); err != nil {
		t.Fatal(err)
	}

	tmp := t.TempDir()
	b, err := os.ReadFile(filepath.Join("..", "..", "testdata", "rollout-sample.jsonl"))
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(tmp, "rollout-1.jsonl"), b, 0o644); err != nil {
		t.Fatal(err)
	}

	res, err := Run(store, tmp, "erica", time.Now())
	if err != nil {
		t.Fatal(err)
	}
	if res.FilesScanned != 1 {
		t.Fatalf("expected filesScanned=1 got %d", res.FilesScanned)
	}
	if res.EventsInserted != 1 {
		t.Fatalf("expected eventsInserted=1 got %d", res.EventsInserted)
	}
}
