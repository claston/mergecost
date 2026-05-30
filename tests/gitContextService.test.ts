import { describe, expect, test } from "vitest";
import { GitContextService } from "../src/git/GitContextService.js";
import type { GitCommandRunner } from "../src/git/GitCommandRunner.js";

class MockRunner implements GitCommandRunner {
  constructor(private readonly map: Record<string, { stdout: string; exitCode: number }>) {}
  async run(args: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    const key = args.join(" ");
    const value = this.map[key] ?? { stdout: "", exitCode: 1 };
    return { stdout: value.stdout, stderr: "", exitCode: value.exitCode };
  }
}

describe("GitContextService", () => {
  test("builds git context", async () => {
    const runner = new MockRunner({
      "rev-parse --is-inside-work-tree": { stdout: "true", exitCode: 0 },
      "rev-parse --show-toplevel": { stdout: "/repo/ofx-engine", exitCode: 0 },
      "branch --show-current": { stdout: "feature/a", exitCode: 0 },
      "branch --format=%(refname:short)": { stdout: "main\nfeature/a", exitCode: 0 },
      "log --since=14 days ago --pretty=format:%H%x1f%an%x1f%ae%x1f%aI%x1f%s": {
        stdout: "abc\x1fA\x1fa@a.com\x1f2026-05-20T00:00:00Z\x1fmsg",
        exitCode: 0,
      },
      "diff --numstat main...HEAD": { stdout: "10\t2\ta.ts\n-\t-\tb.png", exitCode: 0 },
    });

    const service = new GitContextService(runner);
    const context = await service.getContext(14);
    expect(context.isGitRepository).toBe(true);
    expect(context.repoName).toBe("ofx-engine");
    expect(context.baseBranch).toBe("main");
    expect(context.changedFiles).toBe(2);
    expect(context.additions).toBe(10);
  });
});
