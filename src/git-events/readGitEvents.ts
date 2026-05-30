import { existsSync, readFileSync } from "node:fs";
import type { GitEvent } from "../domain/GitEvent.js";

function isGitEvent(value: unknown): value is GitEvent {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    (record.type === "commit" || record.type === "push") &&
    typeof record.timestamp === "string"
  );
}

export function readGitEvents(path: string): GitEvent[] {
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const events: GitEvent[] = [];
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line) as unknown;
      if (isGitEvent(parsed)) events.push(parsed);
    } catch {
      continue;
    }
  }
  return events;
}
