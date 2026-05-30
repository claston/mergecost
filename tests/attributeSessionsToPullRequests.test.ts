import { describe, expect, test } from "vitest";
import { attributeSessionsToPullRequests } from "../src/attribution/attributeSessionsToPullRequests.js";

describe("attributeSessionsToPullRequests", () => {
  test("matches by branch with high confidence", () => {
    const result = attributeSessionsToPullRequests(
      [
        {
          id: "s1",
          provider: "claude_code",
          repoName: "repo",
          branch: "feature/x",
          startedAt: "2026-05-20T12:00:00Z",
          totalTokens: 100,
          estimatedCostUsd: 1,
        },
      ],
      [
        {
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
          updatedAt: "2026-05-20T13:00:00Z",
          mergedAt: "2026-05-20T13:00:00Z",
          additions: 1,
          deletions: 1,
          changedFiles: 1,
          url: "u",
        },
      ],
    );
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].confidence).toBe("high");
    expect(result.unassignedSessions).toHaveLength(0);
  });

  test("matches by commit hash from git events with high confidence", () => {
    const result = attributeSessionsToPullRequests(
      [
        {
          id: "s1",
          provider: "codex",
          repoName: "repo",
          branch: "feature/x",
          startedAt: "2026-05-20T12:00:00Z",
          totalTokens: 100,
          estimatedCostUsd: 1,
        },
      ],
      [
        {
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
          updatedAt: "2026-05-20T13:00:00Z",
          mergedAt: "2026-05-20T13:00:00Z",
          additions: 1,
          deletions: 1,
          changedFiles: 1,
          commitShas: ["abc123"],
          url: "u",
        },
      ],
      [
        {
          type: "commit",
          timestamp: "2026-05-20T12:15:00Z",
          branch: "feature/x",
          commitSha: "abc123",
        },
      ],
    );
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].confidence).toBe("high");
    expect(result.unassignedSessions).toHaveLength(0);
  });
});
