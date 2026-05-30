import { stringify } from "csv-stringify/sync";
import type { UsageLedgerReport } from "../ledger/buildUsageLedgerReport.js";

export function renderUsageLedgerCsvReport(report: UsageLedgerReport): string {
  return stringify(
    report.rows.map((row) => ({
      groupKey: row.groupKey,
      sessions: row.sessions,
      totalTokens: row.totalTokens,
      inputTokens: row.inputTokens,
      cachedInputTokens: row.cachedInputTokens,
      outputTokens: row.outputTokens,
      reasoningOutputTokens: row.reasoningOutputTokens,
      usageEquivalentCostUsd: row.usageEquivalentCostUsd.toFixed(6),
      planAllocationCostUsd: row.planAllocationCostUsd.toFixed(6),
    })),
    { header: true },
  );
}
