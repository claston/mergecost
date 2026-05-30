# mergecostd (Spec 009 first cut)

Local Go daemon for metadata-only Codex usage ingestion into SQLite.

## Commands

```bash
mergecostd scan-now
mergecostd serve
mergecostd status
mergecostd version
```

## Config

Default config file:

```text
~/.mergecost/config.yaml
```

Example:

```yaml
developer_id: erica
database_path: C:\Users\erica\.mergecost\mergecost.db
codex:
  sessions_path: C:\Users\erica\.codex\sessions
scan:
  interval_seconds: 300
server:
  host: 127.0.0.1
  port: 4137
privacy:
  metadata_only: true
```

## API

- `GET /health`
- `POST /scan-now`
- `GET /reports/today`
- `GET /reports/usage?from=YYYY-MM-DD&to=YYYY-MM-DD&groupBy=repo,model`

## Development

```bash
go test ./...
go run ./cmd/mergecostd scan-now
go run ./cmd/mergecostd serve --port 4137
```

## Privacy

The daemon stores metadata only:

- session/model/repo/token counters/timestamps

It does not persist prompt/response/code/diff contents.
