import { describe, expect, test } from "vitest";
import { buildScanReport } from "../src/services/aggregateSessions.js";
import { calculateSessionTotals } from "../src/services/calculateCosts.js";

describe("buildScanReport", () => {
  test("groups and sums by repo+branch", () => {
    const sessions = [
      {
        id: "a",
        provider: "claude_code" as const,
        repoName: "repo",
        branch: "feature/x",
        startedAt: "2026-05-20T10:00:00Z",
        inputTokens: 1000,
      },
      {
        id: "b",
        provider: "codex" as const,
        repoName: "repo",
        branch: "feature/x",
        startedAt: "2026-05-20T11:00:00Z",
        totalTokens: 2000,
      },
    ].map(calculateSessionTotals);

    const report = buildScanReport(sessions, "14d");
    expect(report.groups).toHaveLength(1);
    expect(report.groups[0].sessionsCount).toBe(2);
    expect(report.totalSessions).toBe(2);
  });
});
