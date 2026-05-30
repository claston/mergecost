import { formatNumber } from "../utils/formatNumber.js";
import type { UsageLedgerReport } from "../ledger/buildUsageLedgerReport.js";
import { formatLedgerCost } from "../ledger/buildUsageLedgerReport.js";

export function renderUsageLedgerMarkdownReport(report: UsageLedgerReport): string {
  const lines: string[] = [];
  lines.push(`# MergeCost Usage Ledger Report - ${report.periodLabel}`);
  lines.push("");
  lines.push(`- Group by: ${report.groupBy.join(", ")}`);
  lines.push(`- Cost profile: ${report.costProfile}`);
  lines.push("");
  lines.push(
    "| Group | Sessions | Tokens | Input | Cached input | Output | Usage equiv. | Plan allocation |",
  );
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const row of report.rows) {
    lines.push(
      `| ${row.groupKey} | ${row.sessions} | ${formatNumber(row.totalTokens)} | ${formatNumber(row.inputTokens)} | ${formatNumber(row.cachedInputTokens)} | ${formatNumber(row.outputTokens)} | ${formatLedgerCost(row.usageEquivalentCostUsd)} | ${formatLedgerCost(row.planAllocationCostUsd)} |`,
    );
  }
  lines.push("");
  lines.push(`Total sessions: ${report.totals.sessions}`);
  lines.push("");
  lines.push(`Total tokens: ${formatNumber(report.totals.totalTokens)}`);
  return lines.join("\n");
}
