import type { AiSession } from "../domain/AiSession.js";
import type { GitContextSummary } from "../domain/GitContext.js";
import type { BranchCostSummary, ScanReport } from "../domain/Report.js";

export function buildScanReport(
  sessions: AiSession[],
  since: string,
  gitContext?: GitContextSummary,
): ScanReport {
  const grouped = new Map<string, BranchCostSummary>();

  for (const session of sessions) {
    if (!session.repoName || !session.branch) {
      continue;
    }
    const key = `${session.repoName}::${session.branch}`;
    const existing = grouped.get(key);

    if (!existing) {
      grouped.set(key, {
        repoName: session.repoName,
        branch: session.branch,
        providers: { [session.provider]: 1 },
        sessionsCount: 1,
        inputTokens: session.inputTokens ?? 0,
        outputTokens: session.outputTokens ?? 0,
        cacheTokens: session.cacheTokens ?? 0,
        reasoningTokens: session.reasoningTokens ?? 0,
        totalTokens: session.totalTokens ?? 0,
        estimatedCostUsd: session.estimatedCostUsd ?? 0,
        firstSessionAt: session.startedAt,
        lastSessionAt: session.startedAt,
      });
      continue;
    }

    existing.providers[session.provider] = (existing.providers[session.provider] ?? 0) + 1;
    existing.sessionsCount += 1;
    existing.inputTokens += session.inputTokens ?? 0;
    existing.outputTokens += session.outputTokens ?? 0;
    existing.cacheTokens += session.cacheTokens ?? 0;
    existing.reasoningTokens += session.reasoningTokens ?? 0;
    existing.totalTokens += session.totalTokens ?? 0;
    existing.estimatedCostUsd += session.estimatedCostUsd ?? 0;
    if (new Date(session.startedAt) < new Date(existing.firstSessionAt)) {
      existing.firstSessionAt = session.startedAt;
    }
    if (new Date(session.startedAt) > new Date(existing.lastSessionAt)) {
      existing.lastSessionAt = session.startedAt;
    }
  }

  const groups = [...grouped.values()].sort(
    (a, b) => b.estimatedCostUsd - a.estimatedCostUsd,
  );

  return {
    generatedAt: new Date().toISOString(),
    since,
    totalSessions: sessions.length,
    totalTokens: groups.reduce((sum, group) => sum + group.totalTokens, 0),
    totalEstimatedCostUsd: groups.reduce((sum, group) => sum + group.estimatedCostUsd, 0),
    gitContext,
    groups,
  };
}
