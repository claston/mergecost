import type { PRCostReport } from "../domain/types";

export function buildDashboardInsights(report: PRCostReport): string[] {
  const insights: string[] = [];
  const attributionCoverage =
    report.attributionCoveragePercent ??
    (report.totalSessions > 0 ? ((report.totalSessions - report.unassignedSessions) / report.totalSessions) * 100 : 0);
  if (
    report.totalEstimatedCostUsd > 0 &&
    report.unmergedAiSpend / report.totalEstimatedCostUsd >= 0.25
  ) {
    insights.push("High unmerged AI spend: 25%+ of AI cost is tied to open or closed-unmerged PRs.");
  }
  if (report.unassignedSessions > 0) {
    insights.push("Some AI sessions could not be attributed to a PR. Branch metadata may be missing.");
  }
  if (attributionCoverage < 50) {
    insights.push("Attribution coverage is below 50%. Costs may be noisy until branch/repo metadata improves.");
  }
  if ((report.excludedRepoSessions ?? 0) > 0) {
    insights.push("Sessions from other repositories were excluded from this report scope.");
  }
  const merged = report.pullRequests.filter((p) => p.pullRequest.status === "merged");
  const avgMerged =
    merged.length > 0
      ? merged.reduce((sum, p) => sum + p.estimatedCostUsd, 0) / merged.length
      : 0;
  const max = report.pullRequests.reduce((m, p) => Math.max(m, p.estimatedCostUsd), 0);
  if (avgMerged > 0 && max >= avgMerged * 2) {
    insights.push("One PR is significantly above the average AI cost. Consider reviewing task size or context usage.");
  }
  return insights.slice(0, 3);
}
