import { describe, expect, test } from "vitest";
import { buildPRCostReport } from "../src/attribution/buildPRCostReport.js";

describe("buildPRCostReport", () => {
  test("computes aggregate metrics", () => {
    const report = buildPRCostReport({
      repository: "owner/repo",
      since: "14d",
      sessions: [
        {
          id: "s1",
          provider: "claude_code",
          startedAt: "2026-05-20T10:00:00Z",
          totalTokens: 1000,
          estimatedCostUsd: 2,
        },
      ],
      pullRequestCosts: [
        {
          pullRequest: {
            provider: "github",
            owner: "owner",
            repo: "repo",
            number: 1,
            title: "PR",
            authorLogin: "dev",
            headBranch: "feature/x",
            baseBranch: "main",
            status: "merged",
            createdAt: "2026-05-20T10:00:00Z",
            updatedAt: "2026-05-20T11:00:00Z",
            mergedAt: "2026-05-20T11:00:00Z",
            additions: 10,
            deletions: 5,
            changedFiles: 1,
            url: "u",
          },
          sessions: [],
          sessionsCount: 1,
          inputTokens: 0,
          outputTokens: 0,
          cacheTokens: 0,
          reasoningTokens: 0,
          totalTokens: 1000,
          estimatedCostUsd: 2,
          attributionConfidence: "high",
          reasons: [],
        },
      ],
      unassignedSessions: [],
      warnings: [],
    });
    expect(report.totalEstimatedCostUsd).toBe(2);
    expect(report.mergedPrs).toBe(1);
    expect(report.costPerMergedPr).toBe(2);
    expect(report.attributionCoveragePercent).toBe(100);
    expect(report.assignedCostSharePercent).toBe(100);
  });
});
