import type { PullRequestCost } from "./PullRequestCost.js";

export interface UnassignedSessionSummary {
  sessionsCount: number;
  totalTokens: number;
  estimatedCostUsd: number;
  reasons: string[];
}

export interface PRCostReport {
  generatedAt: string;
  since: string;
  repository: string;
  totalSessions: number;
  totalTokens: number;
  totalEstimatedCostUsd: number;
  assignedSessions: number;
  unassignedSessions: number;
  assignedEstimatedCostUsd: number;
  unassignedEstimatedCostUsd: number;
  attributionCoveragePercent?: number;
  assignedCostSharePercent?: number;
  mergedPrs: number;
  openPrs: number;
  closedUnmergedPrs: number;
  costPerMergedPr?: number;
  unmergedAiSpend: number;
  pullRequests: PullRequestCost[];
  repoScopedSessions?: number;
  excludedRepoSessions?: number;
  unassigned?: UnassignedSessionSummary;
  warnings: string[];
}
