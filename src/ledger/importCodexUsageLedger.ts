import { createHash } from "node:crypto";
import { basename } from "node:path";
import { readFileSync } from "node:fs";
import type { UsageLedgerEvent } from "../domain/UsageLedgerEvent.js";
import { detectLogFiles } from "../importers/detectLogFiles.js";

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

function hashId(parts: string[]): string {
  const hash = createHash("sha256");
  hash.update(parts.join("|"));
  return hash.digest("hex").slice(0, 24);
}

function parseRolloutFile(
  filePath: string,
  developerId: string,
  importedAt: string,
): UsageLedgerEvent | undefined {
  const lines = readFileSync(filePath, "utf8").split("\n").filter((line) => line.trim());
  let sessionId = "";
  let usageStartedAt = "";
  let usageEndedAt = "";
  let repoPath = "";
  let model = "";
  let inputTokens = 0;
  let outputTokens = 0;
  let cachedInputTokens = 0;
  let reasoningOutputTokens = 0;
  let lastRecordOffset = 0;
  let sawTotalUsage = false;
  let hasTokenEvent = false;

  for (let index = 0; index < lines.length; index += 1) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(lines[index]);
    } catch {
      continue;
    }
    const type = String(parsed.type ?? "");
    const timestamp = pickString(parsed.timestamp);
    const payload = (parsed.payload ?? {}) as Record<string, unknown>;

    if (type === "session_meta") {
      sessionId = pickString(payload.id, sessionId);
      usageStartedAt = pickString(payload.timestamp, timestamp, usageStartedAt);
      repoPath = pickString(payload.cwd, repoPath);
      continue;
    }

    if (type === "turn_context") {
      model = pickString(payload.model, model);
      repoPath = pickString(payload.cwd, repoPath);
      continue;
    }

    if (type !== "event_msg" || String(payload.type ?? "") !== "token_count") continue;
    const info = (payload.info ?? {}) as Record<string, unknown>;
    const totalUsage = (info.total_token_usage ?? {}) as Record<string, unknown>;
    const lastUsage = (info.last_token_usage ?? {}) as Record<string, unknown>;
    const hasTotalUsage =
      "input_tokens" in totalUsage ||
      "output_tokens" in totalUsage ||
      "cached_input_tokens" in totalUsage ||
      "reasoning_output_tokens" in totalUsage;

    if (hasTotalUsage) {
      inputTokens = Math.max(inputTokens, toNumber(totalUsage.input_tokens));
      outputTokens = Math.max(outputTokens, toNumber(totalUsage.output_tokens));
      cachedInputTokens = Math.max(cachedInputTokens, toNumber(totalUsage.cached_input_tokens));
      reasoningOutputTokens = Math.max(
        reasoningOutputTokens,
        toNumber(totalUsage.reasoning_output_tokens),
      );
      sawTotalUsage = true;
    } else {
      inputTokens += toNumber(lastUsage.input_tokens);
      outputTokens += toNumber(lastUsage.output_tokens);
      cachedInputTokens += toNumber(lastUsage.cached_input_tokens);
      reasoningOutputTokens += toNumber(lastUsage.reasoning_output_tokens);
    }
    usageEndedAt = pickString(timestamp, usageEndedAt);
    hasTokenEvent = true;
    lastRecordOffset = index + 1;
  }

  if (!hasTokenEvent || !usageStartedAt) return undefined;
  const finalSessionId = sessionId || hashId([filePath, usageStartedAt, developerId]);
  const totalTokens = inputTokens + outputTokens;
  const eventId = `ule_${hashId([filePath, finalSessionId, usageStartedAt, String(totalTokens)])}`;
  return {
    eventId,
    eventType: "ai_usage_session",
    source: "codex_local_log",
    importedAt,
    usageStartedAt,
    usageEndedAt: usageEndedAt || undefined,
    usageDate: usageStartedAt.slice(0, 10),
    developerId,
    provider: "openai",
    tool: "codex",
    model: model || undefined,
    modelSource: model ? "provider_log" : "unknown",
    modelConfidence: model ? "high" : "unknown",
    sessionId: `codex_${finalSessionId}`,
    sourceFile: filePath,
    sourceRecordOffset: lastRecordOffset || undefined,
    repoPath: repoPath || undefined,
    repoName: repoPath ? basename(repoPath) : undefined,
    inputTokens,
    cachedInputTokens,
    outputTokens,
    reasoningOutputTokens,
    totalTokens,
    usageConfidence: sawTotalUsage ? "high" : "medium",
  };
}

export function importCodexUsageLedger(args: {
  sourcePath: string;
  developerId: string;
  since?: Date;
  existingEventIds?: Set<string>;
}): { events: UsageLedgerEvent[]; filesScanned: number; skipped: number } {
  const files = detectLogFiles([args.sourcePath]).filter(
    (file) => file.endsWith(".jsonl") && basename(file).startsWith("rollout-"),
  );
  const importedAt = new Date().toISOString();
  const events: UsageLedgerEvent[] = [];
  let skipped = 0;
  for (const filePath of files) {
    const event = parseRolloutFile(filePath, args.developerId, importedAt);
    if (!event) {
      skipped += 1;
      continue;
    }
    if (args.since && new Date(event.usageStartedAt) < args.since) {
      skipped += 1;
      continue;
    }
    if (args.existingEventIds?.has(event.eventId)) {
      skipped += 1;
      continue;
    }
    events.push(event);
  }
  return { events, filesScanned: files.length, skipped };
}
