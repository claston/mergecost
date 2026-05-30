package main

import (
	"context"
	"database/sql"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"mergecost/daemon/mergecostd/internal/config"
	"mergecost/daemon/mergecostd/internal/db"
	"mergecost/daemon/mergecostd/internal/ledger"
	"mergecost/daemon/mergecostd/internal/scan"
	"mergecost/daemon/mergecostd/internal/server"
)

const version = "0.1.0"

func main() {
	if len(os.Args) < 2 {
		usage()
		return
	}
	switch os.Args[1] {
	case "version":
		fmt.Println(version)
	case "scan-now":
		runScanNow(os.Args[2:])
	case "serve":
		runServe(os.Args[2:])
	case "status":
		runStatus(os.Args[2:])
	default:
		usage()
	}
}

func runScanNow(args []string) {
	fs := flag.NewFlagSet("scan-now", flag.ExitOnError)
	configPath := fs.String("config", config.DefaultConfigPath(), "Path to config yaml")
	codexPath := fs.String("codex-path", "", "Override codex sessions path")
	dbPath := fs.String("db-path", "", "Override sqlite db path")
	developer := fs.String("developer", "", "Override developer id")
	_ = fs.Parse(args)

	cfg := mustConfig(*configPath)
	if *codexPath != "" {
		cfg.Codex.SessionsPath = *codexPath
	}
	if *dbPath != "" {
		cfg.DatabasePath = *dbPath
	}
	if *developer != "" {
		cfg.DeveloperID = *developer
	}
	store := mustStore(cfg.DatabasePath)
	defer store.DB.Close()

	res, err := scan.Run(store, cfg.Codex.SessionsPath, cfg.DeveloperID, time.Now())
	if err != nil {
		fatal(err)
	}
	fmt.Printf("{\"filesScanned\":%d,\"sessionsImported\":%d,\"eventsInserted\":%d,\"duplicates\":%d,\"warnings\":%q}\n",
		res.FilesScanned, res.SessionsImported, res.EventsInserted, res.Duplicates, res.Warnings)
}

func runServe(args []string) {
	fs := flag.NewFlagSet("serve", flag.ExitOnError)
	configPath := fs.String("config", config.DefaultConfigPath(), "Path to config yaml")
	port := fs.Int("port", 0, "Override port")
	_ = fs.Parse(args)

	cfg := mustConfig(*configPath)
	if *port > 0 {
		cfg.Server.Port = *port
	}
	store := mustStore(cfg.DatabasePath)
	defer store.DB.Close()

	app := &server.App{
		Store:        store,
		SessionsPath: cfg.Codex.SessionsPath,
		DeveloperID:  cfg.DeveloperID,
		Version:      version,
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	addr := fmt.Sprintf("%s:%d", cfg.Server.Host, cfg.Server.Port)
	fmt.Printf("mergecostd listening on http://%s\n", addr)
	if err := server.Start(ctx, addr, app.Handler()); err != nil {
		fatal(err)
	}
}

func runStatus(args []string) {
	fs := flag.NewFlagSet("status", flag.ExitOnError)
	configPath := fs.String("config", config.DefaultConfigPath(), "Path to config yaml")
	_ = fs.Parse(args)
	cfg := mustConfig(*configPath)
	store := mustStore(cfg.DatabasePath)
	defer store.DB.Close()
	fmt.Printf("version=%s\n", version)
	fmt.Printf("config=%s\n", *configPath)
	fmt.Printf("db=%s\n", cfg.DatabasePath)
	fmt.Printf("codex_sessions=%s\n", cfg.Codex.SessionsPath)
	fmt.Printf("server=%s:%d\n", cfg.Server.Host, cfg.Server.Port)
	fmt.Printf("usage_events=%d\n", countRows(store.DB, "usage_events"))
	fmt.Printf("import_checkpoints=%d\n", countRows(store.DB, "import_checkpoints"))
	fmt.Printf("last_usage_date=%s\n", lastUsageDate(store.DB))
}

func mustConfig(path string) config.Config {
	cfg, err := config.Load(path)
	if err != nil {
		fatal(err)
	}
	return cfg
}

func mustStore(dbPath string) *ledger.Store {
	if err := os.MkdirAll(filepath.Dir(dbPath), 0o755); err != nil {
		fatal(err)
	}
	conn, err := db.Open(dbPath)
	if err != nil {
		fatal(err)
	}
	s := &ledger.Store{DB: conn}
	if err := s.InitSchema(); err != nil {
		fatal(err)
	}
	return s
}

func usage() {
	fmt.Println("mergecostd <scan-now|serve|status|version> [flags]")
}

func fatal(err error) {
	fmt.Fprintln(os.Stderr, err.Error())
	os.Exit(1)
}

func countRows(db *sql.DB, table string) int64 {
	var count int64
	_ = db.QueryRow(fmt.Sprintf("SELECT COUNT(*) FROM %s", table)).Scan(&count)
	return count
}

func lastUsageDate(db *sql.DB) string {
	var day sql.NullString
	_ = db.QueryRow("SELECT MAX(usage_date) FROM usage_events").Scan(&day)
	if !day.Valid {
		return "none"
	}
	return day.String
}
