package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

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

