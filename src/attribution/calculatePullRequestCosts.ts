import type { PullRequestCost } from "../domain/PullRequestCost.js";
import type { GitHubPullRequest } from "../domain/GitHubPullRequest.js";
import type { AttributionMatch } from "./attributeSessionsToPullRequests.js";

export function calculatePullRequestCosts(
  pullRequests: GitHubPullRequest[],
  matches: AttributionMatch[],
): PullRequestCost[] {
  return pullRequests.map((pr) => {
    const prMatches = matches.filter((m) => m.pullRequest.number === pr.number);
    const sessions = prMatches.map((m) => m.session);
    const inputTokens = sessions.reduce((sum, s) => sum + (s.inputTokens ?? 0), 0);
    const outputTokens = sessions.reduce((sum, s) => sum + (s.outputTokens ?? 0), 0);
    const cacheTokens = sessions.reduce((sum, s) => sum + (s.cacheTokens ?? 0), 0);
    const reasoningTokens = sessions.reduce((sum, s) => sum + (s.reasoningTokens ?? 0), 0);
    const totalTokens = sessions.reduce((sum, s) => sum + (s.totalTokens ?? 0), 0);
    const estimatedCostUsd = sessions.reduce((sum, s) => sum + (s.estimatedCostUsd ?? 0), 0);
    const linesChanged = pr.additions + pr.deletions;
    const confidences = new Set(prMatches.map((m) => m.confidence));
    const attributionConfidence = confidences.has("high")
      ? "high"
      : confidences.has("medium")
        ? "medium"
        : "none";

    return {
      pullRequest: pr,
      sessions,
      sessionsCount: sessions.length,
      inputTokens,
      outputTokens,
      cacheTokens,
      reasoningTokens,
      totalTokens,
      estimatedCostUsd,
      costPerChangedFile: pr.changedFiles > 0 ? estimatedCostUsd / pr.changedFiles : undefined,
      costPer100LinesChanged:
        linesChanged > 0 ? estimatedCostUsd / (linesChanged / 100) : undefined,
      attributionConfidence,
      reasons: [],
    };
  });
}
