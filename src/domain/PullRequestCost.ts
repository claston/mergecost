import type { AiSession } from "./AiSession.js";
import type { GitHubPullRequest } from "./GitHubPullRequest.js";

export type AttributionConfidence = "high" | "medium" | "low" | "none";

export interface PullRequestCost {
  pullRequest: GitHubPullRequest;
  sessions: AiSession[];
  sessionsCount: number;
  inputTokens: number;
  outputTokens: number;
  cacheTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  costPerChangedFile?: number;
  costPer100LinesChanged?: number;
  attributionConfidence: AttributionConfidence;
  reasons: string[];
}
