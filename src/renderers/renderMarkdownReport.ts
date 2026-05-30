import type { ScanReport } from "../domain/Report.js";
import { formatCurrency } from "../utils/formatCurrency.js";
import { formatNumber } from "../utils/formatNumber.js";

export function renderMarkdownReport(report: ScanReport): string {
  const lines: string[] = [];
  lines.push(`# MergeCost Report - last ${report.since.replace("d", " days")}`);
  lines.push("");
  if (report.gitContext) {
    lines.push("## Git Context");
    lines.push("");
    lines.push(`- Repo name: ${report.gitContext.repoName ?? "-"}`);
    lines.push(`- Repo root: ${report.gitContext.repoRoot ?? "-"}`);
    lines.push(`- Current branch: ${report.gitContext.currentBranch ?? "-"}`);
    lines.push(`- Base branch: ${report.gitContext.baseBranch ?? "-"}`);
    lines.push(`- Recent commits: ${report.gitContext.recentCommitsCount ?? 0}`);
    lines.push(`- Changed files: ${report.gitContext.changedFiles ?? 0}`);
    lines.push(`- Additions: ${report.gitContext.additions ?? 0}`);
    lines.push(`- Deletions: ${report.gitContext.deletions ?? 0}`);
    lines.push("");
  }
  lines.push(`- Total AI spend: ${formatCurrency(report.totalEstimatedCostUsd)}`);
  lines.push(`- Total tokens: ${formatNumber(report.totalTokens)}`);
  lines.push(`- Total sessions: ${report.totalSessions}`);
  lines.push("");
  lines.push("| Repo | Branch | AI spend | Tokens | Sessions | Providers |");
  lines.push("|---|---|---:|---:|---:|---|");

  for (const group of report.groups) {
    const providers = Object.entries(group.providers)
      .map(([provider, count]) => `${provider}=${count}`)
      .join(", ");
    lines.push(
      `| ${group.repoName} | ${group.branch} | ${formatCurrency(group.estimatedCostUsd)} | ${formatNumber(group.totalTokens)} | ${group.sessionsCount} | ${providers} |`,
    );
  }

  return lines.join("\n");
}
