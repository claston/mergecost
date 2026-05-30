import type { PRCostReport } from "../domain/PRCostReport.js";
import type { PullRequestCost } from "../domain/PullRequestCost.js";
import type { AiSession } from "../domain/AiSession.js";

export function buildPRCostReport(args: {
  repository: string;
  since: string;
  sessions: AiSession[];
  pullRequestCosts: PullRequestCost[];
  unassignedSessions: AiSession[];
  excludedRepoSessions?: number;
  warnings?: string[];
}): PRCostReport {
  const pullRequests = [...args.pullRequestCosts].sort(
    (a, b) => b.estimatedCostUsd - a.estimatedCostUsd,
  );

  const mergedPrs = pullRequests.filter((p) => p.pullRequest.status === "merged").length;
  const openPrs = pullRequests.filter((p) => p.pullRequest.status === "open").length;
  const closedUnmergedPrs = pullRequests.filter(
    (p) => p.pullRequest.status === "closed_unmerged",
  ).length;

  const mergedCost = pullRequests
    .filter((p) => p.pullRequest.status === "merged")
    .reduce((sum, p) => sum + p.estimatedCostUsd, 0);
  const avgMergedCost = mergedPrs > 0 ? mergedCost / mergedPrs : undefined;

  for (const item of pullRequests) {
    if (item.pullRequest.status === "closed_unmerged" && item.estimatedCostUsd >= 10) {
      item.reasons.push("high AI spend on PR closed without merge");
    }
    if (item.pullRequest.status === "open" && item.estimatedCostUsd >= 10) {
      item.reasons.push("open PR with high AI spend");
    }
    if (
      item.pullRequest.status === "merged" &&
      avgMergedCost !== undefined &&
      item.estimatedCostUsd > avgMergedCost * 2
    ) {
      item.reasons.push("above average AI cost for merged PRs");
    }
    if (item.attributionConfidence === "medium") {
      item.reasons.push("medium confidence attribution; verify branch and time window");
    }
  }

  const assignedSessions = pullRequests.reduce((sum, p) => sum + p.sessionsCount, 0);
  const assignedEstimatedCostUsd = pullRequests.reduce((sum, p) => sum + p.estimatedCostUsd, 0);
  const unassignedEstimatedCostUsd = args.unassignedSessions.reduce(
    (sum, s) => sum + (s.estimatedCostUsd ?? 0),
    0,
  );
  const unassignedTokens = args.unassignedSessions.reduce((sum, s) => sum + (s.totalTokens ?? 0), 0);
  const unmergedAiSpend = pullRequests
    .filter((p) => p.pullRequest.status !== "merged")
    .reduce((sum, p) => sum + p.estimatedCostUsd, 0);
  const totalEstimatedCostUsd = args.sessions.reduce((sum, s) => sum + (s.estimatedCostUsd ?? 0), 0);
  const attributionCoveragePercent =
    args.sessions.length > 0 ? (assignedSessions / args.sessions.length) * 100 : undefined;
  const assignedCostSharePercent =
    totalEstimatedCostUsd > 0 ? (assignedEstimatedCostUsd / totalEstimatedCostUsd) * 100 : undefined;

  return {
    generatedAt: new Date().toISOString(),
    since: args.since,
    repository: args.repository,
    totalSessions: args.sessions.length,
    totalTokens: args.sessions.reduce((sum, s) => sum + (s.totalTokens ?? 0), 0),
    totalEstimatedCostUsd,
    assignedSessions,
    unassignedSessions: args.unassignedSessions.length,
    assignedEstimatedCostUsd,
    unassignedEstimatedCostUsd,
    attributionCoveragePercent,
    assignedCostSharePercent,
    mergedPrs,
    openPrs,
    closedUnmergedPrs,
    costPerMergedPr: mergedPrs > 0 ? mergedCost / mergedPrs : undefined,
    unmergedAiSpend,
    pullRequests,
    repoScopedSessions: args.sessions.length,
    excludedRepoSessions: args.excludedRepoSessions ?? 0,
    unassigned: args.unassignedSessions.length
      ? {
          sessionsCount: args.unassignedSessions.length,
          totalTokens: unassignedTokens,
          estimatedCostUsd: unassignedEstimatedCostUsd,
          reasons: ["no PR branch/time-window match"],
        }
      : undefined,
    warnings: args.warnings ?? [],
  };
}
