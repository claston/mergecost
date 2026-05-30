export interface GitCommit {
  hash: string;
  authorName: string;
  authorEmail: string;
  date: string;
  message: string;
}

export interface GitContext {
  isGitRepository: boolean;
  repoRoot?: string;
  repoName?: string;
  currentBranch?: string;
  baseBranch?: string;
  recentCommitsCount?: number;
  changedFiles?: number;
  additions?: number;
  deletions?: number;
  commits?: GitCommit[];
  warnings: string[];
}

export interface GitContextSummary {
  repoName?: string;
  repoRoot?: string;
  currentBranch?: string;
  baseBranch?: string;
  recentCommitsCount?: number;
  changedFiles?: number;
  additions?: number;
  deletions?: number;
  warnings: string[];
}
