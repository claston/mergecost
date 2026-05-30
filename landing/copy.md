# AI cost per pull request

MergeCost helps engineering teams understand how much AI coding tools cost per PR, repo and branch - locally, without uploading code or prompts.

## Your AI coding bill is growing

Claude Code, Codex, Cursor and Copilot are changing how software gets built. But most teams still cannot answer a simple question:

> Which pull requests caused our AI spend?

Provider dashboards show tokens and usage. MergeCost connects usage to engineering delivery.

## What MergeCost shows

- AI spend by pull request
- Cost per merged PR
- Unmerged AI spend
- Expensive branches
- Sessions not attributed to PRs
- Attribution confidence
- Local dashboard

## How it works

```bash
npx mergecost import --source claude-code
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --format json
npx mergecost dashboard
```

## Privacy-first

- Runs locally
- No code upload
- No prompt upload
- No model response upload
- No telemetry by default
- GitHub access uses pull-request metadata only
- Dashboard runs locally in your browser

## Join the private pilot

We are looking for developers, tech leads and CTOs using AI coding tools heavily.
