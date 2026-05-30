import { describe, expect, test } from "vitest";
import { renderCsvReport } from "../src/renderers/renderCsvReport.js";
import { renderJsonReport } from "../src/renderers/renderJsonReport.js";
import { renderMarkdownReport } from "../src/renderers/renderMarkdownReport.js";
import { renderTextReport } from "../src/renderers/renderTextReport.js";
import type { ScanReport } from "../src/domain/Report.js";

const report: ScanReport = {
  generatedAt: "2026-05-28T00:00:00Z",
  since: "14d",
  totalSessions: 1,
  totalTokens: 1000,
  totalEstimatedCostUsd: 1.23,
  groups: [
    {
      repoName: "repo",
      branch: "main",
      providers: { claude_code: 1 },
      sessionsCount: 1,
      inputTokens: 1000,
      outputTokens: 0,
      cacheTokens: 0,
      reasoningTokens: 0,
      totalTokens: 1000,
      estimatedCostUsd: 1.23,
      firstSessionAt: "2026-05-20T10:00:00Z",
      lastSessionAt: "2026-05-20T10:00:00Z",
    },
  ],
};

describe("renderers", () => {
  test("text renderer", () => {
    expect(renderTextReport(report)).toContain("Repo: repo");
  });

  test("json renderer", () => {
    expect(() => JSON.parse(renderJsonReport(report))).not.toThrow();
  });

  test("csv renderer", () => {
    expect(renderCsvReport(report)).toContain("repoName,branch");
  });

  test("markdown renderer", () => {
    expect(renderMarkdownReport(report)).toContain("| Repo | Branch |");
  });
});
