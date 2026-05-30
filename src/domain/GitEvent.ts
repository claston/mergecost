export type GitEventType = "commit" | "push";

export interface GitEvent {
  type: GitEventType;
  timestamp: string;
  repoName?: string;
  repositoryUrl?: string;
  branch?: string;
  commitSha?: string;
  remoteName?: string;
  remoteRef?: string;
}
