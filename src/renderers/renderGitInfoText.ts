import type { GitContext } from "../domain/GitContext.js";

export function renderGitInfoText(context: GitContext): string {
  if (!context.isGitRepository) {
    return "Not inside a Git repository.";
  }
  const lines = [
    "Git Context",
    "",
    `Repo name: ${context.repoName ?? "-"}`,
    `Repo root: ${context.repoRoot ?? "-"}`,
    `Current branch: ${context.currentBranch ?? "-"}`,
    `Base branch: ${context.baseBranch ?? "-"}`,
    `Recent commits: ${context.recentCommitsCount ?? 0}`,
    `Changed files: ${context.changedFiles ?? 0}`,
    `Additions: ${context.additions ?? 0}`,
    `Deletions: ${context.deletions ?? 0}`,
  ];
  if (context.warnings.length) {
    lines.push("", "Warnings:");
    for (const warning of context.warnings) lines.push(`- ${warning}`);
  }
  return lines.join("\n");
}
