import { describe, expect, test } from "vitest";
import { buildUsageLedgerReport } from "../src/ledger/buildUsageLedgerReport.js";
import type { UsageLedgerEvent } from "../src/domain/UsageLedgerEvent.js";

describe("buildUsageLedgerReport", () => {
  test("groups usage ledger events by repo", () => {
    const events: UsageLedgerEvent[] = [
      {
        eventId: "e1",
        eventType: "ai_usage_session",
        source: "codex_local_log",
        importedAt: "2026-05-28T11:00:00Z",
        usageStartedAt: "2026-05-28T10:00:00Z",
        usageDate: "2026-05-28",
        developerId: "erica",
        provider: "openai",
        tool: "codex",
        model: "gpt-5",
        modelSource: "provider_log",
        modelConfidence: "high",
        sessionId: "s1",
        repoName: "mergecost",
        inputTokens: 1000,
        cachedInputTokens: 800,
        outputTokens: 300,
        reasoningOutputTokens: 120,
        totalTokens: 1300,
        usageConfidence: "high",
      },
      {
        eventId: "e2",
        eventType: "ai_usage_session",
        source: "codex_local_log",
        importedAt: "2026-05-28T11:00:00Z",
        usageStartedAt: "2026-05-28T10:30:00Z",
        usageDate: "2026-05-28",
        developerId: "erica",
        provider: "openai",
        tool: "codex",
        model: "gpt-5",
        modelSource: "provider_log",
        modelConfidence: "high",
        sessionId: "s2",
        repoName: "mergecost",
        inputTokens: 200,
        cachedInputTokens: 100,
        outputTokens: 100,
        reasoningOutputTokens: 50,
        totalTokens: 300,
        usageConfidence: "high",
      },
    ];

    const report = buildUsageLedgerReport({
      events,
      groupBy: ["repo"],
      periodLabel: "today",
      costProfile: "plus-20-usd",
    });
    expect(report.rows).toHaveLength(1);
    expect(report.rows[0].groupKey).toBe("mergecost");
    expect(report.rows[0].totalTokens).toBe(1600);
    expect(report.rows[0].usageEquivalentCostUsd).toBeCloseTo(0.0061375, 10);
    expect(report.pricing.source).toContain("openai.com/api/pricing");
  });
});
