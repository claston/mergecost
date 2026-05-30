# MergeCost Private Pilot Onboarding

## Before you start

You need:

- Node.js 20+
- Git
- A GitHub repository
- Local AI coding usage logs or demo data
- Optional: GitHub token with read-only repository metadata access

## 1. Install from private package

```bash
npm install ./mergecost-0.1.0.tgz
```

## 2. Initialize

```bash
npx mergecost init
```

## 3. Check setup

```bash
npx mergecost doctor
```

## 3.1 Install Git hooks (recommended)

```bash
npx mergecost init-hooks
```

## 4. Import sessions

```bash
npx mergecost import --source claude-code
```

If import fails, use demo data:

```bash
cp ./samples/demo-sessions.json ./.mergecost/sessions.json
```

## 5. Analyze by branch

```bash
npx mergecost scan --input ./.mergecost/sessions.json --since 14d
```

## 6. Analyze by PR

Windows PowerShell:

```powershell
$env:GITHUB_TOKEN="your_token"
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --since 14d --format json
```

macOS/Linux:

```bash
export GITHUB_TOKEN=your_token
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --since 14d --format json
```

## 7. Open dashboard

```bash
npx mergecost dashboard
```

Open `http://localhost:4317` and load `.mergecost/pr-cost-report.json`.

## 8. Share feedback

Please answer the questions in `docs/PILOT_FEEDBACK_FORM.md`.
