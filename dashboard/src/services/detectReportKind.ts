import type { ReportKind } from "../domain/types";

export function detectReportKind(data: unknown): ReportKind {
  if (!data || typeof data !== "object") return "unknown";
  const obj = data as Record<string, unknown>;
  if (
    typeof obj.repository === "string" &&
    Array.isArray(obj.pullRequests) &&
    typeof obj.mergedPrs === "number" &&
    typeof obj.unmergedAiSpend === "number"
  ) {
    return "pr-cost";
  }
  if (
    Array.isArray(obj.groups) &&
    typeof obj.totalEstimatedCostUsd === "number" &&
    typeof obj.totalSessions === "number"
  ) {
    return "scan";
  }
  if (
    typeof obj.periodLabel === "string" &&
    Array.isArray(obj.groupBy) &&
    Array.isArray(obj.rows) &&
    typeof (obj.totals as Record<string, unknown> | undefined)?.totalTokens === "number"
  ) {
    return "ledger";
  }
  return "unknown";
}
