import { describe, expect, test } from "vitest";
import { enrichSessionsWithGitContext } from "../src/services/enrichSessionsWithGitContext.js";

describe("enrichSessionsWithGitContext", () => {
  test("fills missing fields without overriding existing ones", () => {
    const sessions = [
      {
        id: "1",
        provider: "claude_code" as const,
        startedAt: "2026-05-20T10:00:00Z",
      },
      {
        id: "2",
        provider: "claude_code" as const,
        repoName: "existing",
        branch: "feature/x",
        startedAt: "2026-05-20T10:00:00Z",
      },
    ];
    const result = enrichSessionsWithGitContext(sessions, {
      isGitRepository: true,
      repoName: "repo",
      repoRoot: "/tmp/repo",
      currentBranch: "main",
      warnings: [],
    });
    expect(result[0].repoName).toBe("repo");
    expect(result[0].branch).toBe("main");
    expect(result[1].repoName).toBe("existing");
  });
});
