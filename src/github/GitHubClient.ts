import type { GitHubPullRequest } from "../domain/GitHubPullRequest.js";

export interface ListPullRequestsParams {
  owner: string;
  repo: string;
  since: Date;
  includeOpen: boolean;
  includeClosed: boolean;
}

export interface GitHubClient {
  listPullRequests(params: ListPullRequestsParams): Promise<GitHubPullRequest[]>;
}
