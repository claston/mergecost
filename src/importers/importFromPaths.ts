import { readFileSync } from "node:fs";
import type { AiProvider, AiSession } from "../domain/AiSession.js";
import { detectLogFiles } from "./detectLogFiles.js";
import { normalizeUsageRecord } from "./normalizeUsageRecord.js";

function addReason(map: Record<string, number>, reason: string): void {
  map[reason] = (map[reason] ?? 0) + 1;
}

export function importFromPaths(args: {
  source: "claude-code" | "codex" | "generic-jsonl";
  provider: AiProvider;
  sourcePaths: string[];
  since: Date;
}): {
  filesScanned: number;
  recordsScanned: number;
  sessions: AiSession[];
  skippedReasons: Record<string, number>;
  warnings: string[];
} {
  const files = detectLogFiles(args.sourcePaths);
  const skippedReasons: Record<string, number> = {};
  const warnings: string[] = [];
  if (!files.length) {
    warnings.push(
      `No compatible log files found for source ${args.source}. Try providing --source-path.`,
    );
  }
  const sessions: AiSession[] = [];
  let recordsScanned = 0;

  for (const file of files) {
    const lines = readFileSync(file, "utf8").split("\n").filter((line) => line.trim());
    for (const line of lines) {
      recordsScanned += 1;
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(line);
      } catch {
        addReason(skippedReasons, "invalid_json");
        continue;
      }
      const normalized = normalizeUsageRecord(parsed, file, args.provider);
      if (!normalized.session) {
        addReason(skippedReasons, normalized.skippedReason ?? "unsupported_record_shape");
        continue;
      }
      if (new Date(normalized.session.startedAt) < args.since) {
        addReason(skippedReasons, "outside_since_period");
        continue;
      }
      sessions.push(normalized.session);
    }
  }
  return {
    filesScanned: files.length,
    recordsScanned,
    sessions,
    skippedReasons,
    warnings,
  };
}
