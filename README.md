# MergeCost CLI (MVP)

MergeCost answers: how much AI usage and cost your team spent per developer, repo, project and model, with optional PR analysis.

This implementation covers Spec 001 and Spec 002 (`scan` + `git-info` with optional Git context enrichment).

## Install (Local Dev)

```bash
npm install
```

## Build

```bash
npm run build
```

## Test

```bash
npm test
```

## Quick Sample Run

```bash
npm run build
npm run scan:sample
```

## Private Pilot Distribution (No Public npm)

Create a private install package:

```bash
npm run pack:private
```

This generates `mergecost-0.1.0.tgz`.

Install on client machine (macOS/Windows/Linux):

```bash
npm install ./mergecost-0.1.0.tgz
npx mergecost --help
```

Requirements:
- Node.js 20+
- Git installed

Pilot onboarding guide:
- [PILOT_INSTALL.md](./PILOT_INSTALL.md)

## Private Pilot (Spec 007)

Pilot docs:
- [docs/PILOT_ONBOARDING.md](./docs/PILOT_ONBOARDING.md)
- [docs/PRIVACY_CHECKLIST.md](./docs/PRIVACY_CHECKLIST.md)
- [docs/PILOT_FEEDBACK_FORM.md](./docs/PILOT_FEEDBACK_FORM.md)
- [docs/PILOT_INTERVIEW_SCRIPT.md](./docs/PILOT_INTERVIEW_SCRIPT.md)
- [docs/PILOT_SUCCESS_CRITERIA.md](./docs/PILOT_SUCCESS_CRITERIA.md)
- [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md)

Landing:
- [landing/README.md](./landing/README.md)
- [landing/copy.md](./landing/copy.md)
- [landing/index.html](./landing/index.html)

Demo data:
- `samples/demo-sessions.json`
- `samples/demo-pr-cost-report.json`
- `dashboard/public/demo/pr-cost-report-demo.json`

## Project Workspace

MergeCost stores generated artifacts in `./.mergecost/` by default (project-local).

Recommended `.gitignore`:

```gitignore
.mergecost/
```

## Usage

```bash
node dist/cli.js scan --input ./samples/sample-ai-sessions.json --since 14d
node dist/cli.js scan --input ./samples/sample-ai-sessions.csv --since 14d
node dist/cli.js scan --input ./samples/sample-ai-sessions.json --since 14d --format json --output report.json
node dist/cli.js scan --input ./samples/sample-ai-sessions.json --since 14d --format csv --output report.csv
node dist/cli.js scan --input ./samples/sample-ai-sessions.json --since 14d --format markdown --output report.md
```

Git context:

```bash
node dist/cli.js git-info
node dist/cli.js scan --input ./samples/sample-ai-sessions.json --since 14d --use-git-context
```

Usage ledger (Spec 008 direction):

```bash
node dist/cli.js ledger-import-codex --source-path "C:\\Users\\erica\\.codex\\sessions" --developer erica
node dist/cli.js ledger-report --period today --group-by repo
node dist/cli.js ledger-report --period 7d --group-by developer,repo,model --format json --output .mergecost/ledger-report.json
```

PR cost by GitHub Pull Request:

```bash
set GITHUB_TOKEN=ghp_xxx
node dist/cli.js pr-cost --input ./samples/sample-ai-sessions.json --repo owner/repo --since 14d
node dist/cli.js pr-cost --input ./samples/sample-ai-sessions.json --repo owner/repo --since 14d --format json --output pr-cost-report.json
```

Importing agent logs:

```bash
node dist/cli.js import --source generic-jsonl --source-path ./fixtures/generic-jsonl/normalized.jsonl
node dist/cli.js import --source claude-code --source-path ./fixtures/claude-code
node dist/cli.js import --source codex --source-path ./fixtures/codex --dry-run
```

Defaults:
- `import` writes `.mergecost/sessions.json` (or `.mergecost/sessions.csv` when `--format csv`)
- `scan --format json` writes `.mergecost/scan-report.json`
- `pr-cost --format json` writes `.mergecost/pr-cost-report.json`
- text output still goes to terminal by default

Initialize workspace:

```bash
node dist/cli.js init
```

Install Git hooks for commit/push metadata (recommended for better PR attribution):

```bash
node dist/cli.js init-hooks
```

Local dashboard:

```bash
npm run dashboard:build
node dist/cli.js dashboard
```

Then open `http://localhost:4317` and load a report JSON (`pr-cost` preferred).

## Supported Input Shape

Required fields:
- `id`
- `provider`
- `startedAt`

`repoName` and `branch` can be inferred with `--use-git-context` when running inside a Git repository.
Optional token/cost fields are calculated when missing.

## Privacy

MergeCost CLI runs locally and does not upload your code, prompts, model responses, diffs, secrets or repository files. This MVP reads only the metadata file you provide and generates local reports.
