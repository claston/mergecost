# MergeCost Pilot Install Guide

This guide explains how to install and run MergeCost for private pilot testing (without public npm).

## Requirements

- Node.js 20+
- Git installed

Check versions:

```bash
node -v
git --version
```

## 1. Receive the package

You should receive a file like:

```text
mergecost-0.1.0.tgz
```

## 2. Install (project-local, recommended)

Inside your project folder:

```bash
npm install ./mergecost-0.1.0.tgz
```

Run:

```bash
npx mergecost --help
```

## 3. Initialize workspace

```bash
npx mergecost init
```

This creates:

- `.mergecost/`
- `.mergecostrc`
- `.mergecost/demo-normalized.jsonl` (local demo fixture for first-run test)

Recommended `.gitignore` entry:

```gitignore
.mergecost/
```

## 4. Check local setup

```bash
npx mergecost doctor
```

## 4.1 Install Git hooks (recommended)

```bash
npx mergecost init-hooks
```

This enables `.mergecost/git-events.jsonl` (commit/push metadata) and improves PR attribution quality.

## 5. Quick local test with fixture

```bash
npx mergecost import --source generic-jsonl --source-path ./.mergecost/demo-normalized.jsonl
npx mergecost scan --input ./.mergecost/sessions.json --since 90d --format json
```

Expected outputs:

- `.mergecost/sessions.json`
- `.mergecost/scan-report.json`

## 6. PR-cost test (real repo)

Set GitHub token:

### Windows (PowerShell)

```powershell
$env:GITHUB_TOKEN="ghp_xxx"
```

### macOS/Linux

```bash
export GITHUB_TOKEN=ghp_xxx
```

Run:

```bash
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --since 14d --format json
```

Expected output:

- `.mergecost/pr-cost-report.json`

## 7. Open dashboard

```bash
npx mergecost dashboard
```

Open:

```text
http://localhost:4317
```

Load `.mergecost/pr-cost-report.json` or use the demo report button.

## Notes

- MergeCost is local-first and metadata-only in this MVP.
- `pr-cost` uses GitHub API for PR metadata.
- If global install is preferred, you can use:

```bash
npm install -g ./mergecost-0.1.0.tgz
mergecost --help
```

## Windows troubleshooting (EPERM / locked files)

If `npm install ./mergecost-0.1.0.tgz` fails with `EPERM` in `node_modules`, run this in project root:

```powershell
taskkill /F /IM node.exe 2>$null
Remove-Item -LiteralPath .\node_modules\mergecost -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath .\node_modules\.mergecost* -Recurse -Force -ErrorAction SilentlyContinue
npm cache verify
npm install .\mergecost-0.1.0.tgz
```
