export type PullRequestStatus = "open" | "merged" | "closed_unmerged";

export interface GitHubPullRequest {
  provider: "github";
  owner: string;
  repo: string;
  number: number;
  title: string;
  authorLogin: string;
  headBranch: string;
  baseBranch: string;
  status: PullRequestStatus;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  mergedAt?: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  commitsCount?: number;
  commentsCount?: number;
  reviewCommentsCount?: number;
  commitShas?: string[];
  url: string;
}
