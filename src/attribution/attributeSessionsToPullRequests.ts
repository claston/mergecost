import type { AiSession } from "../domain/AiSession.js";
import type { GitHubPullRequest } from "../domain/GitHubPullRequest.js";
import type { GitEvent } from "../domain/GitEvent.js";

export interface AttributionMatch {
  pullRequest: GitHubPullRequest;
  session: AiSession;
  confidence: "high" | "medium";
}

export interface AttributionResult {
  matches: AttributionMatch[];
  unassignedSessions: AiSession[];
}

const DAY = 24 * 60 * 60 * 1000;

function prEndDate(pr: GitHubPullRequest): Date {
  return new Date(pr.mergedAt ?? pr.closedAt ?? pr.updatedAt);
}

export function attributeSessionsToPullRequests(
  sessions: AiSession[],
  pullRequests: GitHubPullRequest[],
  gitEvents: GitEvent[] = [],
): AttributionResult {
  const matches: AttributionMatch[] = [];
  const unassignedSessions: AiSession[] = [];
  const commitToPullRequest = new Map<string, GitHubPullRequest>();
  for (const pr of pullRequests) {
    for (const sha of pr.commitShas ?? []) {
      if (!commitToPullRequest.has(sha)) commitToPullRequest.set(sha, pr);
    }
  }

  for (const session of sessions) {
    const sessionTime = new Date(session.startedAt).getTime();
    const relatedCommit = gitEvents
      .filter((event) => {
        if (event.type !== "commit") return false;
        if (!event.commitSha || !event.branch || !session.branch) return false;
        if (event.branch !== session.branch) return false;
        const eventTime = new Date(event.timestamp).getTime();
        return eventTime >= sessionTime && eventTime <= sessionTime + 3 * DAY;
      })
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())[0];

    if (relatedCommit?.commitSha) {
      const commitPr = commitToPullRequest.get(relatedCommit.commitSha);
      if (commitPr) {
        matches.push({ pullRequest: commitPr, session, confidence: "high" });
        continue;
      }
    }

    const startedAt = new Date(session.startedAt);
    const highCandidates = pullRequests.filter((pr) => {
      if (!session.branch || session.branch !== pr.headBranch) return false;
      const startWindow = new Date(new Date(pr.createdAt).getTime() - 7 * DAY);
      const endWindow = new Date(prEndDate(pr).getTime() + DAY);
      return startedAt >= startWindow && startedAt <= endWindow;
    });

    if (highCandidates.length === 1) {
      matches.push({ pullRequest: highCandidates[0], session, confidence: "high" });
      continue;
    }

    const mediumCandidates = pullRequests.filter((pr) => {
      if (!session.repoName || session.repoName !== pr.repo) return false;
      const startWindow = new Date(new Date(pr.createdAt).getTime() - DAY);
      const endWindow = new Date(prEndDate(pr).getTime() + DAY);
      return startedAt >= startWindow && startedAt <= endWindow;
    });

    if (mediumCandidates.length === 1) {
      matches.push({ pullRequest: mediumCandidates[0], session, confidence: "medium" });
      continue;
    }

    unassignedSessions.push(session);
  }

  return { matches, unassignedSessions };
}
