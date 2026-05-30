import type { PRCostReport } from "../domain/PRCostReport.js";
import { formatCurrency } from "../utils/formatCurrency.js";
import { formatNumber } from "../utils/formatNumber.js";

export function renderPRCostMarkdownReport(report: PRCostReport): string {
  const lines: string[] = [];
  lines.push(`# MergeCost PR Cost Report - last ${report.since.replace("d", " days")}`);
  lines.push("");
  lines.push(`- Repo: ${report.repository}`);
  lines.push(`- Total AI spend: ${formatCurrency(report.totalEstimatedCostUsd)}`);
  lines.push(`- Assigned AI spend: ${formatCurrency(report.assignedEstimatedCostUsd)}`);
  lines.push(`- Unassigned AI spend: ${formatCurrency(report.unassignedEstimatedCostUsd)}`);
  if (report.attributionCoveragePercent !== undefined) {
    lines.push(`- Attribution coverage: ${report.attributionCoveragePercent.toFixed(1)}% of sessions`);
  }
  if (report.assignedCostSharePercent !== undefined) {
    lines.push(`- Assigned cost share: ${report.assignedCostSharePercent.toFixed(1)}% of total AI spend`);
  }
  if (report.excludedRepoSessions && report.excludedRepoSessions > 0) {
    lines.push(`- Excluded sessions (other repos): ${report.excludedRepoSessions}`);
  }
  lines.push(`- Merged PRs: ${report.mergedPrs}`);
  lines.push(`- Open PRs: ${report.openPrs}`);
  lines.push(`- Closed without merge: ${report.closedUnmergedPrs}`);
  lines.push(
    `- Cost per merged PR: ${report.costPerMergedPr !== undefined ? formatCurrency(report.costPerMergedPr) : "-"}`,
  );
  lines.push(`- Unmerged AI spend: ${formatCurrency(report.unmergedAiSpend)}`);
  lines.push("");
  lines.push("| PR | Title | Status | Branch | AI spend | Tokens | Sessions | Changed files | Confidence |");
  lines.push("|---:|---|---|---|---:|---:|---:|---:|---|");
  for (const item of report.pullRequests) {
    lines.push(
      `| #${item.pullRequest.number} | ${item.pullRequest.title} | ${item.pullRequest.status} | ${item.pullRequest.headBranch} | ${formatCurrency(item.estimatedCostUsd)} | ${formatNumber(item.totalTokens)} | ${item.sessionsCount} | ${item.pullRequest.changedFiles} | ${item.attributionConfidence} |`,
    );
  }
  return lines.join("\n");
}
