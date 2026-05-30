import type { PRCostReport } from "../domain/PRCostReport.js";
import { formatCurrency } from "../utils/formatCurrency.js";
import { formatNumber } from "../utils/formatNumber.js";

export function renderPRCostTextReport(report: PRCostReport): string {
  const lines: string[] = [];
  lines.push(`MergeCost PR Cost Report - last ${report.since.replace("d", " days")}`);
  lines.push("");
  lines.push(`Repo: ${report.repository}`);
  lines.push(`Total AI spend: ${formatCurrency(report.totalEstimatedCostUsd)}`);
  lines.push(`Assigned AI spend: ${formatCurrency(report.assignedEstimatedCostUsd)}`);
  lines.push(`Unassigned AI spend: ${formatCurrency(report.unassignedEstimatedCostUsd)}`);
  if (report.attributionCoveragePercent !== undefined) {
    lines.push(`Attribution coverage: ${report.attributionCoveragePercent.toFixed(1)}% of sessions`);
  }
  if (report.assignedCostSharePercent !== undefined) {
    lines.push(`Assigned cost share: ${report.assignedCostSharePercent.toFixed(1)}% of total AI spend`);
  }
  if (report.excludedRepoSessions && report.excludedRepoSessions > 0) {
    lines.push(`Excluded sessions (other repos): ${report.excludedRepoSessions}`);
  }
  lines.push(`Merged PRs: ${report.mergedPrs}`);
  lines.push(`Open PRs: ${report.openPrs}`);
  lines.push(`Closed without merge: ${report.closedUnmergedPrs}`);
  lines.push(
    `Cost per merged PR: ${report.costPerMergedPr !== undefined ? formatCurrency(report.costPerMergedPr) : "-"}`,
  );
  lines.push(`Unmerged AI spend: ${formatCurrency(report.unmergedAiSpend)}`);
  lines.push("");
  for (const pr of report.pullRequests) {
    lines.push(`#${pr.pullRequest.number} ${pr.pullRequest.title}`);
    lines.push(`Status: ${pr.pullRequest.status}`);
    lines.push(`Author: ${pr.pullRequest.authorLogin}`);
    lines.push(`Branch: ${pr.pullRequest.headBranch}`);
    lines.push(`AI spend: ${formatCurrency(pr.estimatedCostUsd)}`);
    lines.push(`Tokens: ${formatNumber(pr.totalTokens)}`);
    lines.push(`Sessions: ${pr.sessionsCount}`);
    lines.push(`Changed files: ${pr.pullRequest.changedFiles}`);
    lines.push(
      `Additions/Deletions: +${pr.pullRequest.additions} / -${pr.pullRequest.deletions}`,
    );
    lines.push(`Attribution confidence: ${pr.attributionConfidence}`);
    if (pr.reasons.length) {
      lines.push("Reasons:");
      for (const reason of pr.reasons) lines.push(`- ${reason}`);
    }
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}
