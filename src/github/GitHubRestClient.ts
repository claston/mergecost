import type { GitHubPullRequest, PullRequestStatus } from "../domain/GitHubPullRequest.js";
import { AppError } from "../errors/AppError.js";
import type { GitHubClient, ListPullRequestsParams } from "./GitHubClient.js";

interface GitHubPullListItem {
  number: number;
  title: string;
  state: "open" | "closed";
  merged_at: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  html_url: string;
  user: { login: string } | null;
  head: { ref: string };
  base: { ref: string };
}

interface GitHubPullDetails extends GitHubPullListItem {
  additions: number;
  deletions: number;
  changed_files: number;
  commits: number;
  comments: number;
  review_comments: number;
}

interface GitHubPullCommit {
  sha: string;
}

function mapStatus(state: "open" | "closed", mergedAt: string | null): PullRequestStatus {
  if (state === "open") return "open";
  if (mergedAt) return "merged";
  return "closed_unmerged";
}

export class GitHubRestClient implements GitHubClient {
  constructor(private readonly token: string) {}

  async listPullRequests(params: ListPullRequestsParams): Promise<GitHubPullRequest[]> {
    const all: GitHubPullRequest[] = [];
    const perPage = 100;
    const maxItems = 300;
    for (let page = 1; page <= 3; page += 1) {
      const listUrl = `https://api.github.com/repos/${params.owner}/${params.repo}/pulls?state=all&sort=updated&direction=desc&per_page=${perPage}&page=${page}`;
      const listRes = await fetch(listUrl, { headers: this.headers() });
      this.throwIfApiError(listRes, params.owner, params.repo);
      const items = (await listRes.json()) as GitHubPullListItem[];
      if (!items.length) break;

      const candidates = items.filter((item) => new Date(item.updated_at) >= params.since);
      if (!candidates.length && items.every((item) => new Date(item.updated_at) < params.since)) {
        break;
      }

      for (const item of candidates) {
        const detailsRes = await fetch(
          `https://api.github.com/repos/${params.owner}/${params.repo}/pulls/${item.number}`,
          { headers: this.headers() },
        );
        this.throwIfApiError(detailsRes, params.owner, params.repo);
        const detail = (await detailsRes.json()) as GitHubPullDetails;
        const commitShas = await this.listCommitShas(params.owner, params.repo, item.number);
        const status = mapStatus(detail.state, detail.merged_at);
        if ((status === "open" && !params.includeOpen) || (status === "closed_unmerged" && !params.includeClosed)) {
          continue;
        }
        all.push({
          provider: "github",
          owner: params.owner,
          repo: params.repo,
          number: detail.number,
          title: detail.title,
          authorLogin: detail.user?.login ?? "unknown",
          headBranch: detail.head.ref,
          baseBranch: detail.base.ref,
          status,
          createdAt: detail.created_at,
          updatedAt: detail.updated_at,
          closedAt: detail.closed_at ?? undefined,
          mergedAt: detail.merged_at ?? undefined,
          additions: detail.additions ?? 0,
          deletions: detail.deletions ?? 0,
          changedFiles: detail.changed_files ?? 0,
          commitsCount: detail.commits ?? 0,
          commentsCount: detail.comments ?? 0,
          reviewCommentsCount: detail.review_comments ?? 0,
          commitShas,
          url: detail.html_url,
        });
        if (all.length >= maxItems) {
          return all;
        }
      }
    }
    return all;
  }

  private async listCommitShas(owner: string, repo: string, number: number): Promise<string[]> {
    const shas: string[] = [];
    for (let page = 1; page <= 3; page += 1) {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/pulls/${number}/commits?per_page=100&page=${page}`,
        { headers: this.headers() },
      );
      this.throwIfApiError(response, owner, repo);
      const items = (await response.json()) as GitHubPullCommit[];
      if (!items.length) break;
      for (const item of items) {
        if (item.sha) shas.push(item.sha);
      }
    }
    return shas;
  }

  private headers() {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "mergecost-cli",
    };
  }

  private throwIfApiError(response: Response, owner: string, repo: string): void {
    if (response.ok) return;
    if (response.status === 401 || response.status === 403) {
      throw new AppError("GitHub API authentication failed. Check your token permissions.");
    }
    if (response.status === 404) {
      throw new AppError(`GitHub repository not found or not accessible: ${owner}/${repo}.`);
    }
    if (response.status === 429) {
      throw new AppError(
        "GitHub API rate limit exceeded. Try again later or use a token with higher limits.",
      );
    }
    throw new AppError(`GitHub API error: ${response.status}`);
  }
}
