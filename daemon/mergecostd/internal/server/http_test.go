package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"mergecost/daemon/mergecostd/internal/codex"
	"mergecost/daemon/mergecostd/internal/db"
	"mergecost/daemon/mergecostd/internal/ledger"
)

func TestHealthEndpoint(t *testing.T) {
	conn, err := db.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	store := &ledger.Store{DB: conn}
	if err := store.InitSchema(); err != nil {
		t.Fatal(err)
	}
	app := &App{Store: store, Version: "0.1.0"}
	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	w := httptest.NewRecorder()
	app.Handler().ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	var body map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["status"] != "ok" {
		t.Fatalf("unexpected status: %v", body["status"])
	}
}

func TestReportsUsageEndpoint(t *testing.T) {
	conn, err := db.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	store := &ledger.Store{DB: conn}
	if err := store.InitSchema(); err != nil {
		t.Fatal(err)
	}
	now := time.Now().UTC().Format(time.RFC3339)
	_, err = store.InsertUsageEvent(&codex.UsageEvent{
		ID: "e1", Source: "codex", SessionID: "s1", UsageStartedAt: "2026-05-29T10:00:00Z",
		UsageDate: "2026-05-29", RepoName: "mergecost", Model: "gpt-5.3-codex",
		InputTokens: 10, OutputTokens: 20, TotalTokens: 30, ImportedAt: now, CreatedAt: now,
	})
	if err != nil {
		t.Fatal(err)
	}

	app := &App{Store: store, Version: "0.1.0"}
	req := httptest.NewRequest(http.MethodGet, "/reports/usage?from=2026-05-29&to=2026-05-29&groupBy=repo,model", nil)
	w := httptest.NewRecorder()
	app.Handler().ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
	var body map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	totals, ok := body["totals"].(map[string]any)
	if !ok {
		t.Fatalf("expected totals object, got %T", body["totals"])
	}
	if totals["inputTokens"] != float64(10) {
		t.Fatalf("expected inputTokens=10 got %v", totals["inputTokens"])
	}
	if totals["outputTokens"] != float64(20) {
		t.Fatalf("expected outputTokens=20 got %v", totals["outputTokens"])
	}
}
