package server

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"mergecost/daemon/mergecostd/internal/ledger"
	"mergecost/daemon/mergecostd/internal/scan"
)

type App struct {
	Store       *ledger.Store
	SessionsPath string
	DeveloperID string
	Version     string
}

func (a *App) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"status": "ok", "version": a.Version})
	})
	mux.HandleFunc("/scan-now", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		res, err := scan.Run(a.Store, a.SessionsPath, a.DeveloperID, time.Now())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, res)
	})
	mux.HandleFunc("/reports/today", func(w http.ResponseWriter, _ *http.Request) {
		day := time.Now().UTC().Format("2006-01-02")
		total, groups, err := a.Store.ReportToday(day)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"period":      "today",
			"totalTokens": total,
			"groups":      groups,
		})
	})
	mux.HandleFunc("/reports/usage", func(w http.ResponseWriter, r *http.Request) {
		from := strings.TrimSpace(r.URL.Query().Get("from"))
		to := strings.TrimSpace(r.URL.Query().Get("to"))
		if from == "" || to == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{
				"error": "from and to are required in YYYY-MM-DD",
			})
			return
		}
		groupBy := ledger.ParseGroupByParam(r.URL.Query().Get("groupBy"))
		total, groups, err := a.Store.ReportUsage(from, to, groupBy)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"period":      "custom",
			"from":        from,
			"to":          to,
			"groupBy":     groupBy,
			"totalTokens": total,
			"groups":      groups,
		})
	})
	return mux
}

func Start(ctx context.Context, addr string, h http.Handler) error {
	srv := &http.Server{Addr: addr, Handler: h}
	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdownCtx)
	}()
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		return err
	}
	return nil
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
