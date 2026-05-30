import { basename } from "node:path";
import type { AiProvider, AiSession } from "../domain/AiSession.js";
import { calculateSessionTotals } from "../services/calculateCosts.js";
import { hashSessionId } from "./hashSessionId.js";

function getNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

function getAt(obj: Record<string, unknown>, path: string[]): unknown {
  let current: unknown = obj;
  for (const part of path) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function inferProvider(raw: Record<string, unknown>, defaultProvider: AiProvider): AiProvider {
  const tool = String(raw.tool ?? raw.provider ?? "").toLowerCase();
  if (tool.includes("claude")) return "claude_code";
  if (tool.includes("codex")) return "codex";
  if (tool.includes("cursor")) return "cursor";
  if (tool.includes("copilot")) return "copilot";
  if (tool.includes("gemini")) return "gemini";
  return defaultProvider;
}

export function normalizeUsageRecord(
  raw: Record<string, unknown>,
  sourcePath: string,
  defaultProvider: AiProvider,
): { session?: AiSession; skippedReason?: string } {
  const startedAt = String(
    raw.startedAt ?? raw.started_at ?? raw.timestamp ?? raw.created_at ?? "",
  ).trim();
  if (!startedAt) return { skippedReason: "missing_started_at" };

  const inputTokens = getNumber(
    raw.inputTokens ??
      raw.input_tokens ??
      getAt(raw, ["usage", "input_tokens"]) ??
      getAt(raw, ["message", "usage", "input_tokens"]),
  );
  const outputTokens = getNumber(
    raw.outputTokens ??
      raw.output_tokens ??
      getAt(raw, ["usage", "output_tokens"]) ??
      getAt(raw, ["message", "usage", "output_tokens"]),
  );
  const cacheTokens = getNumber(
    raw.cacheTokens ??
      raw.cache_tokens ??
      getAt(raw, ["usage", "cache_tokens"]) ??
      getAt(raw, ["usage", "cache_read_input_tokens"]) ??
      getAt(raw, ["usage", "cache_creation_input_tokens"]) ??
      getAt(raw, ["message", "usage", "cache_read_input_tokens"]),
  );
  const reasoningTokens = getNumber(
    raw.reasoningTokens ??
      raw.reasoning_tokens ??
      getAt(raw, ["usage", "reasoning_tokens"]) ??
      getAt(raw, ["message", "usage", "reasoning_tokens"]),
  );
  const totalTokens = getNumber(raw.totalTokens ?? raw.total_tokens);
  const estimatedCostUsd = getNumber(raw.estimatedCostUsd ?? raw.estimated_cost_usd ?? raw.cost_usd);

  if (
    inputTokens === undefined &&
    outputTokens === undefined &&
    cacheTokens === undefined &&
    reasoningTokens === undefined &&
    totalTokens === undefined &&
    estimatedCostUsd === undefined
  ) {
    return { skippedReason: "missing_usage" };
  }

  const repoPath = String(raw.repoPath ?? raw.repo_path ?? raw.cwd ?? "").trim() || undefined;
  const repoName = String(raw.repoName ?? raw.repo_name ?? "").trim() || (repoPath ? basename(repoPath) : undefined);
  const branch = String(raw.branch ?? "").trim() || undefined;
  const provider = inferProvider(raw, defaultProvider);
  const idBase = String(raw.id ?? raw.session_id ?? "").trim();
  const id = idBase
    ? `${provider}_${idBase}`
    : `${provider}_${hashSessionId([
        provider,
        sourcePath,
        startedAt,
        String(raw.model ?? ""),
        String(inputTokens ?? ""),
        String(outputTokens ?? ""),
        String(totalTokens ?? ""),
      ])}`;

  const session = calculateSessionTotals({
    id,
    provider,
    model: String(raw.model ?? "").trim() || undefined,
    repoPath,
    repoName,
    branch,
    startedAt,
    endedAt: String(raw.endedAt ?? raw.ended_at ?? "").trim() || undefined,
    inputTokens,
    outputTokens,
    cacheTokens,
    reasoningTokens,
    totalTokens,
    estimatedCostUsd,
  });

  return { session };
}
