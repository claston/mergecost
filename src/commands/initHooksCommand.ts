import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Command } from "commander";
import { AppError } from "../errors/AppError.js";

const POST_COMMIT_HOOK = `#!/bin/sh
set -eu

GIT_DIR="$(git rev-parse --git-dir 2>/dev/null || true)"
[ -n "$GIT_DIR" ] || exit 0
REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || true)"
[ -n "$REPO_ROOT" ] || exit 0
MERGECOST_DIR="$REPO_ROOT/.mergecost"
mkdir -p "$MERGECOST_DIR"
EVENTS_FILE="$MERGECOST_DIR/git-events.jsonl"

COMMIT_SHA="$(git rev-parse HEAD 2>/dev/null || true)"
BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || true)"
REMOTE_URL="$(git config --get remote.origin.url 2>/dev/null || true)"
REPO_NAME="$(basename "$REPO_ROOT")"
TIMESTAMP="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

printf '{"type":"commit","timestamp":"%s","repoName":"%s","repositoryUrl":"%s","branch":"%s","commitSha":"%s"}\\n' "$TIMESTAMP" "$REPO_NAME" "$REMOTE_URL" "$BRANCH" "$COMMIT_SHA" >> "$EVENTS_FILE"
`;

const POST_PUSH_HOOK = `#!/bin/sh
set -eu

REMOTE_NAME="$1"
REMOTE_URL="$2"
REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || true)"
[ -n "$REPO_ROOT" ] || exit 0
MERGECOST_DIR="$REPO_ROOT/.mergecost"
mkdir -p "$MERGECOST_DIR"
EVENTS_FILE="$MERGECOST_DIR/git-events.jsonl"
REPO_NAME="$(basename "$REPO_ROOT")"

while read -r LOCAL_REF LOCAL_SHA REMOTE_REF REMOTE_SHA
do
  [ -n "$LOCAL_REF" ] || continue
  BRANCH="\${LOCAL_REF#refs/heads/}"
  TIMESTAMP="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  printf '{"type":"push","timestamp":"%s","repoName":"%s","repositoryUrl":"%s","branch":"%s","commitSha":"%s","remoteName":"%s","remoteRef":"%s"}\\n' "$TIMESTAMP" "$REPO_NAME" "$REMOTE_URL" "$BRANCH" "$LOCAL_SHA" "$REMOTE_NAME" "$REMOTE_REF" >> "$EVENTS_FILE"
done
`;

export function registerInitHooksCommand(program: Command): void {
  program
    .command("init-hooks")
    .description("Install local Git hooks that collect commit/push metadata for MergeCost")
    .option("--force", "Overwrite existing post-commit and post-push hooks", false)
    .action((options: { force: boolean }) => {
      const gitDir = join(process.cwd(), ".git");
      if (!existsSync(gitDir)) {
        throw new AppError("Current directory is not a Git repository (.git not found).");
      }

      const hooksDir = join(gitDir, "hooks");
      mkdirSync(hooksDir, { recursive: true });
      const postCommitPath = join(hooksDir, "post-commit");
      const postPushPath = join(hooksDir, "post-push");

      if (!options.force && (existsSync(postCommitPath) || existsSync(postPushPath))) {
        throw new AppError(
          "Git hooks already exist. Use --force to overwrite post-commit and post-push.",
        );
      }

      writeFileSync(postCommitPath, POST_COMMIT_HOOK, { encoding: "utf8", mode: 0o755 });
      writeFileSync(postPushPath, POST_PUSH_HOOK, { encoding: "utf8", mode: 0o755 });

      process.stdout.write("Installed Git hooks:\n");
      process.stdout.write("- .git/hooks/post-commit\n");
      process.stdout.write("- .git/hooks/post-push\n\n");
      process.stdout.write("Events will be written to ./.mergecost/git-events.jsonl\n");
    });
}
