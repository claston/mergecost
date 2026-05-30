import type { UsageLedgerEvent } from "../domain/UsageLedgerEvent.js";
import { formatCurrency } from "../utils/formatCurrency.js";

export type LedgerGroupField =
  | "developer"
  | "repo"
  | "project"
  | "model"
  | "day"
  | "provider"
  | "tool"
  | "costCenter"
  | "client";

export interface UsageLedgerReportRow {
  groupKey: string;
  sessions: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningOutputTokens: number;
  totalTokens: number;
  usageEquivalentCostUsd: number;
  planAllocationCostUsd: number;
}

export interface UsageLedgerReport {
  generatedAt: string;
  periodLabel: string;
  groupBy: LedgerGroupField[];
  costProfile: string;
  totals: {
    sessions: number;
    totalTokens: number;
    usageEquivalentCostUsd: number;
    planAllocationCostUsd: number;
  };
  pricing: {
    source: string;
    asOf: string;
    fallbackModel: string;
  };
  rows: UsageLedgerReportRow[];
}

const MONTHLY_PLAN_USD = 20;
const PRICING_SOURCE = "https://openai.com/api/pricing/";
const PRICING_AS_OF = "2026-05-28";
const FALLBACK_MODEL = "gpt-5.4";

interface ModelRates {
  inputPerMillion: number;
  cachedInputPerMillion: number;
  outputPerMillion: number;
}

const MODEL_RATES: Record<string, ModelRates> = {
  "gpt-5.5": { inputPerMillion: 5, cachedInputPerMillion: 0.5, outputPerMillion: 30 },
  "gpt-5.4": { inputPerMillion: 2.5, cachedInputPerMillion: 0.25, outputPerMillion: 15 },
  "gpt-5.4 mini": { inputPerMillion: 0.75, cachedInputPerMillion: 0.075, outputPerMillion: 4.5 },
};

const MODEL_ALIASES: Record<string, string> = {
  "gpt-5.3-codex": "gpt-5.4",
};

function normalizeModel(model?: string): string {
  return (model ?? "").trim().toLowerCase();
}

function resolveRates(model?: string): ModelRates {
  const normalized = normalizeModel(model);
  const aliased = MODEL_ALIASES[normalized] ?? normalized;
  return MODEL_RATES[aliased] ?? MODEL_RATES[FALLBACK_MODEL];
}

function calculateUsageEquivalentCostUsd(event: UsageLedgerEvent): number {
  const rates = resolveRates(event.model);
  const nonCachedInputTokens = Math.max(event.inputTokens - event.cachedInputTokens, 0);
  const inputCost = (nonCachedInputTokens / 1_000_000) * rates.inputPerMillion;
  const cachedInputCost = (event.cachedInputTokens / 1_000_000) * rates.cachedInputPerMillion;
  const outputCost = (event.outputTokens / 1_000_000) * rates.outputPerMillion;
  return inputCost + cachedInputCost + outputCost;
}

function toKey(event: UsageLedgerEvent, field: LedgerGroupField): string {
  if (field === "developer") return event.developerId || "unknown";
  if (field === "repo") return event.repoName || "unknown";
  if (field === "project") return event.project || "unmapped";
  if (field === "model") return event.model || "unknown";
  if (field === "day") return event.usageDate || event.usageStartedAt.slice(0, 10);
  if (field === "provider") return event.provider || "unknown";
  if (field === "tool") return event.tool || "unknown";
  if (field === "costCenter") return event.costCenter || "unmapped";
  return event.client || "unmapped";
}

export function buildUsageLedgerReport(args: {
  events: UsageLedgerEvent[];
  groupBy: LedgerGroupField[];
  periodLabel: string;
  costProfile: string;
}): UsageLedgerReport {
  const groups = new Map<string, UsageLedgerReportRow>();
  const overallTokens = args.events.reduce((sum, event) => sum + event.totalTokens, 0);
  for (const event of args.events) {
    const groupKey = args.groupBy.map((field) => toKey(event, field)).join(" | ");
    const row = groups.get(groupKey) ?? {
      groupKey,
      sessions: 0,
      inputTokens: 0,
      cachedInputTokens: 0,
      outputTokens: 0,
      reasoningOutputTokens: 0,
      totalTokens: 0,
      usageEquivalentCostUsd: 0,
      planAllocationCostUsd: 0,
    };
    row.sessions += 1;
    row.inputTokens += event.inputTokens;
    row.cachedInputTokens += event.cachedInputTokens;
    row.outputTokens += event.outputTokens;
    row.reasoningOutputTokens += event.reasoningOutputTokens;
    row.totalTokens += event.totalTokens;
    row.usageEquivalentCostUsd += calculateUsageEquivalentCostUsd(event);
    row.planAllocationCostUsd =
      overallTokens > 0 ? (row.totalTokens / overallTokens) * MONTHLY_PLAN_USD : 0;
    groups.set(groupKey, row);
  }

  const rows = Array.from(groups.values()).sort((a, b) => b.totalTokens - a.totalTokens);
  const usageEquivalentCostUsd = rows.reduce((sum, row) => sum + row.usageEquivalentCostUsd, 0);
  const planAllocationCostUsd = rows.reduce((sum, row) => sum + row.planAllocationCostUsd, 0);
  return {
    generatedAt: new Date().toISOString(),
    periodLabel: args.periodLabel,
    groupBy: args.groupBy,
    costProfile: args.costProfile,
    totals: {
      sessions: args.events.length,
      totalTokens: overallTokens,
      usageEquivalentCostUsd,
      planAllocationCostUsd,
    },
    pricing: {
      source: PRICING_SOURCE,
      asOf: PRICING_AS_OF,
      fallbackModel: FALLBACK_MODEL,
    },
    rows,
  };
}

export function formatLedgerCost(value: number): string {
  return formatCurrency(value);
}
