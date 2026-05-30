export type ReportKind = "pr-cost" | "scan" | "ledger" | "unknown";

export interface PullRequestCost {
  pullRequest: {
    number: number;
    title: string;
    status: "open" | "merged" | "closed_unmerged";
    authorLogin: string;
    headBranch: string;
    changedFiles: number;
    additions: number;
    deletions: number;
    url: string;
  };
  sessionsCount: number;
  totalTokens: number;
  estimatedCostUsd: number;
  attributionConfidence: "high" | "medium" | "low" | "none";
  reasons: string[];
}

export interface PRCostReport {
  repository: string;
  totalEstimatedCostUsd: number;
  assignedEstimatedCostUsd: number;
  unassignedEstimatedCostUsd: number;
  attributionCoveragePercent?: number;
  assignedCostSharePercent?: number;
  repoScopedSessions?: number;
  excludedRepoSessions?: number;
  totalSessions: number;
  mergedPrs: number;
  openPrs: number;
  closedUnmergedPrs: number;
  costPerMergedPr?: number;
  unmergedAiSpend: number;
  pullRequests: PullRequestCost[];
  unassignedSessions: number;
  warnings: string[];
}

export interface ScanReport {
  totalEstimatedCostUsd: number;
  totalTokens: number;
  totalSessions: number;
  groups: Array<{
    repoName: string;
    branch: string;
    sessionsCount: number;
    totalTokens: number;
    estimatedCostUsd: number;
    providers: Record<string, number>;
  }>;
}

export interface UsageLedgerReport {
  generatedAt: string;
  periodLabel: string;
  groupBy: string[];
  costProfile: string;
  totals: {
    sessions: number;
    totalTokens: number;
    usageEquivalentCostUsd: number;
    planAllocationCostUsd: number;
  };
  pricing?: {
    source: string;
    asOf: string;
    fallbackModel: string;
  };
  rows: Array<{
    groupKey: string;
    sessions: number;
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    reasoningOutputTokens: number;
    totalTokens: number;
    usageEquivalentCostUsd: number;
    planAllocationCostUsd: number;
  }>;
}
