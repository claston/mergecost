# Privacy

MergeCost is local-first and metadata-only in this MVP.

- Runs locally on the developer machine
- Does not upload source code
- Does not upload prompts
- Does not upload model responses
- Does not upload diffs/patches
- Does not collect telemetry by default
- Dashboard processes files locally in the browser

Network access in MVP:

- `pr-cost` calls GitHub API for pull-request metadata when requested by the user.
- Other commands operate on local files and local Git context.
