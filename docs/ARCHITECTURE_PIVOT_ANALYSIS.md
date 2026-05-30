# MergeCost Architecture Pivot Analysis

Date: 2026-05-29  
Scope: current TypeScript project vs Spec 009 pivot (Go daemon + SQLite)

## 1. Current Project Structure Map

Top-level (relevant):

- `src/`: TypeScript CLI application and domain logic
- `dashboard/`: React + Vite local dashboard (source + built assets)
- `tests/`: CLI/domain unit tests
- `docs/`: product/spec documents (`SPEC001` to `SPEC009`)
- `fixtures/`: synthetic and testable log samples (`claude-code`, `codex`, `generic-jsonl`)
- `samples/`: manual sample session/report inputs
- `landing/`: pilot landing page and copy
- `.mergecost/`: local generated artifacts (workspace output)

Main code modules in `src/`:

- `commands/`: CLI command entry points
- `importers/`: pluggable importers (`codex`, `claude-code`, `generic-jsonl`)
- `ledger/`: usage ledger import/report logic (JSONL based)
- `git/`, `github/`, `attribution/`: Git context and PR attribution
- `dashboard/serveDashboard.ts`: static server for built dashboard
- `domain/`: shared TypeScript domain types

## 2. Commands Available Today

CLI commands (`mergecost --help`):

- `scan`
- `git-info`
- `pr-cost`
- `import`
- `dashboard`
- `init`
- `init-hooks`
- `doctor`
- `ledger-import-codex`
- `ledger-report`

NPM scripts (root `package.json`):

- `dev`, `build`, `test`, `typecheck`
- `scan:sample`
- `dashboard:dev`, `dashboard:build`, `dashboard:test`
- `prepack`, `pack:private`

## 3. Technologies in Use

Backend/CLI stack:

- Node.js (>=20)
- TypeScript (ESM)
- Commander.js (CLI)
- Zod (schema validation)
- csv-parse / csv-stringify (CSV I/O)
- Native `fetch` for GitHub REST calls

Frontend/dashboard stack:

- React 18
- Vite 5
- Vitest + Testing Library

Storage currently:

- Local files only (no SQL database)
- JSON/CSV inputs and outputs
- JSONL ledger file (`.mergecost/usage-ledger.jsonl`)
- JSONL git events (`.mergecost/git-events.jsonl`)

## 4. Where the Current CLI Lives

- Entry point: `src/cli.ts`
- Built binary target: `dist/cli.js`
- Package bin mapping: `mergecost -> dist/cli.js`

## 5. Where the Current Dashboard Lives

- Frontend source: `dashboard/src/`
- Build output: `dashboard/dist/`
- Local server bridge: `src/dashboard/serveDashboard.ts`
- CLI command: `src/commands/dashboardCommand.ts`

## 6. How Data Is Modeled Today

Primary TypeScript models:

- `AiSession` (`src/domain/AiSession.ts`)
  - normalized session-level metadata and token/cost fields
- `UsageLedgerEvent` (`src/domain/UsageLedgerEvent.ts`)
  - ledger event format (metadata + tokens + attribution hints)
- `Report`, `PRCostReport`, `PullRequestCost`, `ImportReport`
  - report envelopes for scan/import/pr-cost/ledger outputs

Current persistence pattern:

- append/read JSONL in filesystem
- no database migrations
- no daemon state store
- no robust incremental checkpoint store for Codex ledger import yet

## 7. What Already Satisfies Specs 001-008

### Spec 001 - CLI Local MVP

Status: mostly complete  
Evidence:

- `scan` command supports JSON/CSV input
- since filtering
- text/json/csv/markdown output
- samples and tests exist

### Spec 002 - Git Local Context

Status: mostly complete  
Evidence:

- `git-info` command implemented
- local Git detection/root/branch/base branch heuristics
- commit and diff stats collection
- `scan --use-git-context` enrichment path exists

### Spec 003 - GitHub PR Attribution

Status: complete for MVP, heuristic attribution  
Evidence:

- `pr-cost` command implemented
- GitHub REST client integration
- PR status coverage (open/merged/closed_unmerged)
- report output formats and attribution warnings

### Spec 004 - Real Agent Log Importers

Status: partially complete  
Evidence:

- pluggable importer registry
- `generic-jsonl`, `claude-code`, `codex` importers
- fixtures and tests included
  Gaps:
- no robust cross-version parser hardening for all real vendor log variants
- `--use-git-context` on `import` is reserved, not fully realized

### Spec 005 - Local Web Dashboard MVP

Status: complete for MVP  
Evidence:

- local `dashboard` command
- report kind detection (`pr-cost`, `scan`, `ledger`)
- filterable PR table and drill-in details
- demo report path

### Spec 006 - Packaging/Distribution/Developer Experience

Status: mostly complete  
Evidence:

- npm package bin and build pipeline
- `.mergecostrc` support
- `init` and `doctor` commands
- pilot/private package flow docs
  Gaps:
- no structured logging levels (`--verbose`, `--quiet`) across commands

### Spec 007 - MVP Pilot Readiness

Status: mostly complete (docs and assets)  
Evidence:

- pilot docs/checklists/interview/success criteria
- landing page assets and messaging

### Spec 008 - Usage Ledger and Project-Level Costing

Status: partially complete  
Evidence:

- `ledger-import-codex` and `ledger-report`
- `UsageLedgerEvent` model
- usage-equivalent and plan-allocation report columns
  Gaps:
- command naming diverges from nested `mergecost ledger ...` shape
- no checkpoint store for incremental imports
- ledger storage is JSONL only (no SQLite)

## 8. What Is Incomplete Today

- no Go daemon project yet (`daemon/mergecostd` absent)
- no SQLite usage ledger
- no persistent checkpoint table/store for reliable repeated scans
- no local daemon HTTP API (`/health`, `/scan-now`, `/reports/today`)
- no background or periodic scan loop architecture

## 9. What Is Misaligned with New Vision

New vision (Spec 009) requires low-friction automatic local collection.  
Current architecture still depends on manual CLI invocation patterns:

- manual `ledger-import-codex` runs
- file-based JSONL append flow
- no always-on collector process
- no daemon-owned ingestion state

Secondary misalignment:

- current product emphasis still includes PR-attribution-first workflows
- new direction prioritizes usage ledger reliability by dev/repo/project/model/day first

## 10. Components to Keep

Keep as strategic assets:

- domain modeling work in TypeScript (`AiSession`, `UsageLedgerEvent`, reports)
- importer parsing knowledge and fixtures (especially Codex learnings)
- dashboard app and report UX
- pilot docs, privacy docs, onboarding docs
- existing tests as behavior reference

## 11. Components to Deprecate (Later, Not Now)

Deprioritize over time (do not delete now):

- manual-first CLI flows as primary data collection mechanism
- legacy scan/report paths tied to manual session files
- fragile PR-attribution assumptions as core product story

Candidate future role:

- keep CLI commands as diagnostics/backfill utilities around daemon data

## 12. Proposed Monorepo Structure

Recommended target:

```text
mergecost/
  apps/
    dashboard/
    api/                       # future
  packages/
    core/
    fixtures/
  daemon/
    mergecostd/
      cmd/mergecostd/main.go
      internal/{config,codex,db,ledger,server,sync,watcher}
      migrations/
      testdata/
      go.mod
  docs/
```

Practical migration bridge (lower risk first):

```text
mergecost/
  src/                         # keep current TypeScript CLI
  dashboard/                   # keep current dashboard for now
  daemon/mergecostd/           # add Go daemon incrementally
  docs/
  fixtures/
```

Decision: start with bridge structure first to avoid destabilizing current CLI/dashboard while daemon matures.

## 13. Incremental Plan to Add Go Daemon

1. Create `daemon/mergecostd` module, baseline command/subcommands.
2. Implement config loader (`~/.mergecost/config.yaml` + flag overrides).
3. Add SQLite bootstrap + migrations for:
   - `usage_events`
   - `import_checkpoints`
   - `settings`
4. Implement Codex parser v1 for `rollout-*.jsonl` with metadata-only guarantee.
5. Implement `scan-now` ingestion flow and dedupe by deterministic event id.
6. Persist/update checkpoints per source file.
7. Add local HTTP API:
   - `GET /health`
   - `POST /scan-now`
   - `GET /reports/today`
8. Add tests for parser, store, checkpoint, API endpoints.
9. Document daemon runbook (`daemon/mergecostd/README.md`).
10. Integrate dashboard consumption via daemon JSON endpoints (or keep TS report loader as interim).

## 14. Migration Risks

Technical risks:

- divergence between TS parser behavior and Go parser behavior
- token aggregation edge cases (`total_token_usage` vs `last_token_usage`)
- duplicate imports without strong checkpoint logic
- Windows path handling and cross-platform file scanning differences

Product risks:

- temporary user confusion between CLI-led and daemon-led workflows
- partial overlap of reports during transition
- PR-attribution expectations vs ledger-first positioning shift

Operational risks:

- no installer/service manager yet (out of scope now)
- local daemon lifecycle management still manual in MVP

## 15. Recommended Next Steps

- Approve this analysis as baseline for implementation phase.
- Start Spec 009 Etapa 2 with `daemon/mergecostd` scaffolding.
- Keep TypeScript code intact and use it as behavior reference tests during Go implementation.
- Prioritize correctness of ledger ingestion/checkpoint before any advanced UX.

## Acceptance Criteria Tracking (Spec 009)

Current status for Spec 009 acceptance bullets:

- `docs/ARCHITECTURE_PIVOT_ANALYSIS.md` exists: DONE
- analysis maps current project + gaps from Specs 001-008: DONE
- `daemon/mergecostd` exists: DONE
- `go test ./...` in daemon: DONE
- `scan-now` import + SQLite + dedupe + local API + daemon README: DONE

Implementation has now progressed beyond Etapa 1, and this status block reflects current completion.
