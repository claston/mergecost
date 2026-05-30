import type { AiSession } from "../domain/AiSession.js";
import type { GitContext } from "../domain/GitContext.js";

export function enrichSessionsWithGitContext(
  sessions: AiSession[],
  gitContext: GitContext,
): AiSession[] {
  if (!gitContext.isGitRepository) return sessions;

  return sessions.map((session) => ({
    ...session,
    repoName: session.repoName || gitContext.repoName,
    repoPath: session.repoPath || gitContext.repoRoot,
    branch: session.branch || gitContext.currentBranch,
  }));
}
