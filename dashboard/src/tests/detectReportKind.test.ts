import { describe, expect, test } from "vitest";
import { detectReportKind } from "../services/detectReportKind";

describe("detectReportKind", () => {
  test("detects pr-cost", () => {
    expect(
      detectReportKind({
        repository: "a/b",
        pullRequests: [],
        mergedPrs: 1,
        unmergedAiSpend: 0,
      }),
    ).toBe("pr-cost");
  });

  test("detects scan", () => {
    expect(
      detectReportKind({
        groups: [],
        totalEstimatedCostUsd: 1,
        totalSessions: 1,
      }),
    ).toBe("scan");
  });

  test("detects ledger", () => {
    expect(
      detectReportKind({
        periodLabel: "7d",
        groupBy: ["repo"],
        totals: { totalTokens: 1234 },
        rows: [],
      }),
    ).toBe("ledger");
  });
});
