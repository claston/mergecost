package scan

import (
	"os"
	"path/filepath"
	"strings"
	"time"

	"mergecost/daemon/mergecostd/internal/codex"
	"mergecost/daemon/mergecostd/internal/ledger"
)

type Result struct {
	FilesScanned      int      `json:"filesScanned"`
	SessionsImported  int      `json:"sessionsImported"`
	EventsInserted    int      `json:"eventsInserted"`
	Duplicates        int      `json:"duplicates"`
	Warnings          []string `json:"warnings"`
}

func Run(store *ledger.Store, sessionsPath, developerID string, now time.Time) (Result, error) {
	var out Result
	err := filepath.WalkDir(sessionsPath, func(path string, d os.DirEntry, err error) error {
		if err != nil || d == nil || d.IsDir() {
			return nil
		}
		name := filepath.Base(path)
		if !strings.HasPrefix(name, "rollout-") || filepath.Ext(name) != ".jsonl" {
			return nil
		}
		out.FilesScanned++
		ev, warnings, parseErr := codex.ParseRolloutFile(path, developerID, now)
		out.Warnings = append(out.Warnings, warnings...)
		if parseErr != nil {
			out.Warnings = append(out.Warnings, "parse_error:"+name)
			return nil
		}
		if ev == nil {
			return nil
		}
		out.SessionsImported++
		inserted, err := store.InsertUsageEvent(ev)
		if err != nil {
			return err
		}
		if inserted {
			out.EventsInserted++
		} else {
			out.Duplicates++
		}
		if st, err := os.Stat(path); err == nil {
			_ = store.UpsertCheckpoint("codex", path, st.Size(), st.ModTime(), ev.LastEventOffset, ev.TotalTokens)
		}
		return nil
	})
	return out, err
}

