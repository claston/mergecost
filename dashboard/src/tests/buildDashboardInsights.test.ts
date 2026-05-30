import { describe, expect, test } from "vitest";
import { buildDashboardInsights } from "../services/buildDashboardInsights";

describe("buildDashboardInsights", () => {
  test("builds up to 3 insights", () => {
    const insights = buildDashboardInsights({
      repository: "demo/mergecost",
      totalEstimatedCostUsd: 100,
      assignedEstimatedCostUsd: 90,
      unassignedEstimatedCostUsd: 10,
      totalSessions: 10,
      mergedPrs: 1,
      openPrs: 1,
      closedUnmergedPrs: 1,
      costPerMergedPr: 10,
      unmergedAiSpend: 40,
      unassignedSessions: 2,
      warnings: [],
      pullRequests: [
        {
          pullRequest: {
            number: 1,
            title: "A",
            status: "merged",
            authorLogin: "a",
            headBranch: "x",
            changedFiles: 1,
            additions: 1,
            deletions: 1,
            url: "u",
          },
          sessionsCount: 1,
          totalTokens: 1,
          estimatedCostUsd: 30,
          attributionConfidence: "high",
          reasons: [],
        },
      ],
    });
    expect(insights.length).toBeGreaterThan(0);
    expect(insights.length).toBeLessThanOrEqual(3);
  });
});
