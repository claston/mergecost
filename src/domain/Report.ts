import type { GitContextSummary } from "./GitContext.js";

export interface BranchCostSummary {
  repoName: string;
  branch: string;
  providers: Record<string, number>;
  sessionsCount: number;
  inputTokens: number;
  outputTokens: number;
  cacheTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  firstSessionAt: string;
  lastSessionAt: string;
}

export interface ScanReport {
  generatedAt: string;
  since: string;
  totalSessions: number;
  totalTokens: number;
  totalEstimatedCostUsd: number;
  gitContext?: GitContextSummary;
  groups: BranchCostSummary[];
}
