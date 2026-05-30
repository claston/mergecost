import { homedir } from "node:os";
import { basename } from "node:path";
import { readFileSync } from "node:fs";
import { detectLogFiles } from "./detectLogFiles.js";
import { calculateSessionTotals } from "../services/calculateCosts.js";
import type { AgentLogImporter, ImportOptions, ImportResult } from "./AgentLogImporter.js";
import { hashSessionId } from "./hashSessionId.js";
import type { AiSession } from "../domain/AiSession.js";

function addReason(map: Record<string, number>, reason: string): void {
  map[reason] = (map[reason] ?? 0) + 1;
}

function toNumber(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function parseCodexSessionFile(filePath: string): { session?: AiSession; skippedReason?: string } {
  const lines = readFileSync(filePath, "utf8").split("\n").filter((line) => line.trim());
  let sessionId = "";
  let startedAt = "";
  let repoPath = "";
  let totalInput = 0;
  let totalOutput = 0;
  let totalCache = 0;
  let totalReasoning = 0;
  let hasUsage = false;

  for (const line of lines) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    const type = String(parsed.type ?? "");
    const timestamp = pickString(parsed.timestamp);
    const payload = (parsed.payload ?? {}) as Record<string, unknown>;

    if (type === "session_meta") {
      const sessionPayload = payload as Record<string, unknown>;
      sessionId = pickString(sessionPayload.id, sessionId);
      startedAt = pickString(sessionPayload.timestamp, timestamp, startedAt);
      repoPath = pickString(sessionPayload.cwd, repoPath);
      continue;
    }

    if (type === "event_msg") {
      const eventType = String((payload as Record<string, unknown>).type ?? "");
      if (eventType === "token_count") {
        const info = ((payload as Record<string, unknown>).info ?? {}) as Record<string, unknown>;
        const totalUsage = (info.total_token_usage ?? {}) as Record<string, unknown>;
        const lastUsage = (info.last_token_usage ?? {}) as Record<string, unknown>;

        const hasTotalUsage =
          "input_tokens" in totalUsage ||
          "output_tokens" in totalUsage ||
          "cached_input_tokens" in totalUsage ||
          "reasoning_output_tokens" in totalUsage;

        if (hasTotalUsage) {
          totalInput = Math.max(totalInput, toNumber(totalUsage.input_tokens));
          totalOutput = Math.max(totalOutput, toNumber(totalUsage.output_tokens));
          totalCache = Math.max(totalCache, toNumber(totalUsage.cached_input_tokens));
          totalReasoning = Math.max(totalReasoning, toNumber(totalUsage.reasoning_output_tokens));
        } else {
          totalInput += toNumber(lastUsage.input_tokens);
          totalOutput += toNumber(lastUsage.output_tokens);
          totalCache += toNumber(lastUsage.cached_input_tokens);
          totalReasoning += toNumber(lastUsage.reasoning_output_tokens);
        }
        hasUsage = true;
      }
    }
  }

  if (!startedAt) return { skippedReason: "missing_started_at" };
  if (!hasUsage) return { skippedReason: "missing_usage" };
  const id =
    sessionId.trim() ||
    hashSessionId([filePath, startedAt, String(totalInput), String(totalOutput), String(totalCache)]);
  const session = calculateSessionTotals({
    id: `codex_${id}`,
    provider: "codex",
    model: "codex",
    repoPath: repoPath || undefined,
    repoName: repoPath ? basename(repoPath) : undefined,
    branch: undefined,
    startedAt,
    inputTokens: totalInput,
    outputTokens: totalOutput,
    cacheTokens: totalCache,
    reasoningTokens: totalReasoning,
  });
  return { session };
}

export class CodexImporter implements AgentLogImporter {
  source = "codex" as const;

  async detectDefaultPaths(): Promise<string[]> {
    const home = homedir();
    return [`${home}/.codex`, `${home}/.config/codex`, `${home}/.openai/codex`];
  }

  async import(options: ImportOptions): Promise<ImportResult> {
    const sourcePaths = options.sourcePath ? [options.sourcePath] : await this.detectDefaultPaths();
    const files = detectLogFiles(sourcePaths);
    const skippedReasons: Record<string, number> = {};
    const warnings: string[] = [
      "Warning: codex importer is experimental. Use --source-path if auto-detection fails.",
    ];
    if (!files.length) {
      warnings.push(`No compatible log files found for source ${this.source}. Try providing --source-path.`);
    }
    const sessions: AiSession[] = [];
    for (const file of files) {
      const parsed = parseCodexSessionFile(file);
      if (!parsed.session) {
        addReason(skippedReasons, parsed.skippedReason ?? "unsupported_record_shape");
        continue;
      }
      if (new Date(parsed.session.startedAt) < options.since) {
        addReason(skippedReasons, "outside_since_period");
        continue;
      }
      sessions.push(parsed.session);
    }
    const skipped = Object.values(skippedReasons).reduce((a, b) => a + b, 0);
    return {
      source: this.source,
      sourcePaths,
      filesScanned: files.length,
      recordsScanned: files.length,
      sessionsImported: sessions.length,
      sessionsSkipped: skipped,
      sessions,
      warnings,
      skippedReasons,
    };
  }
}
