import { basename } from "node:path";
import type { GitCommit, GitContext } from "../domain/GitContext.js";
import type { GitCommandRunner } from "./GitCommandRunner.js";

function parseCommits(stdout: string): GitCommit[] {
  if (!stdout) return [];
  return stdout
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [hash, authorName, authorEmail, date, message] = line.split("\x1f");
      return { hash, authorName, authorEmail, date, message };
    });
}

function parseNumstat(stdout: string): { changedFiles: number; additions: number; deletions: number } {
  const lines = stdout.split("\n").filter(Boolean);
  let additions = 0;
  let deletions = 0;
  for (const line of lines) {
    const [a, d] = line.split("\t");
    additions += a === "-" ? 0 : Number(a || 0);
    deletions += d === "-" ? 0 : Number(d || 0);
  }
  return { changedFiles: lines.length, additions, deletions };
}

export class GitContextService {
  constructor(private readonly runner: GitCommandRunner) {}

  async getContext(sinceDays: number, baseBranchInput?: string): Promise<GitContext> {
    const warnings: string[] = [];
    const inside = await this.runner.run(["rev-parse", "--is-inside-work-tree"]);
    if (inside.exitCode !== 0 || inside.stdout !== "true") {
      return { isGitRepository: false, warnings };
    }

    const rootRes = await this.runner.run(["rev-parse", "--show-toplevel"]);
    const repoRoot = rootRes.exitCode === 0 ? rootRes.stdout : undefined;
    const repoName = repoRoot ? basename(repoRoot) : undefined;

    const branchRes = await this.runner.run(["branch", "--show-current"]);
    const currentBranch = branchRes.exitCode === 0 ? branchRes.stdout : undefined;
    if (!currentBranch) {
      warnings.push("Could not detect current branch. Repository may be in detached HEAD state.");
    }

    let baseBranch = baseBranchInput;
    if (!baseBranch) {
      const branchesRes = await this.runner.run(["branch", "--format=%(refname:short)"]);
      const branches = branchesRes.stdout.split("\n").map((b) => b.trim()).filter(Boolean);
      baseBranch = ["main", "master", "develop"].find((candidate) => branches.includes(candidate));
      if (!baseBranch) {
        warnings.push("Could not detect base branch. Diff stats will not be available.");
      }
    }

    const logRes = await this.runner.run([
      "log",
      `--since=${sinceDays} days ago`,
      "--pretty=format:%H%x1f%an%x1f%ae%x1f%aI%x1f%s",
    ]);
    const commits = logRes.exitCode === 0 ? parseCommits(logRes.stdout) : [];
    if (logRes.exitCode !== 0) warnings.push("Could not collect recent commits.");

    let changedFiles: number | undefined;
    let additions: number | undefined;
    let deletions: number | undefined;
    if (baseBranch) {
      const diffRes = await this.runner.run(["diff", "--numstat", `${baseBranch}...HEAD`]);
      if (diffRes.exitCode === 0) {
        const stats = parseNumstat(diffRes.stdout);
        changedFiles = stats.changedFiles;
        additions = stats.additions;
        deletions = stats.deletions;
      } else {
        warnings.push(`Could not collect diff stats for base branch ${baseBranch}.`);
      }
    }

    return {
      isGitRepository: true,
      repoRoot,
      repoName,
      currentBranch,
      baseBranch,
      recentCommitsCount: commits.length,
      changedFiles,
      additions,
      deletions,
      commits,
      warnings,
    };
  }
}
