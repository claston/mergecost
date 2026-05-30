import { stringify } from "csv-stringify/sync";
import type { PRCostReport } from "../domain/PRCostReport.js";

export function renderPRCostCsvReport(report: PRCostReport): string {
  return stringify(
    report.pullRequests.map((item) => ({
      prNumber: item.pullRequest.number,
      title: item.pullRequest.title,
      status: item.pullRequest.status,
      author: item.pullRequest.authorLogin,
      branch: item.pullRequest.headBranch,
      sessionsCount: item.sessionsCount,
      totalTokens: item.totalTokens,
      estimatedCostUsd: item.estimatedCostUsd.toFixed(2),
      changedFiles: item.pullRequest.changedFiles,
      additions: item.pullRequest.additions,
      deletions: item.pullRequest.deletions,
      costPerChangedFile:
        item.costPerChangedFile === undefined ? "" : item.costPerChangedFile.toFixed(2),
      costPer100LinesChanged:
        item.costPer100LinesChanged === undefined ? "" : item.costPer100LinesChanged.toFixed(2),
      attributionConfidence: item.attributionConfidence,
      url: item.pullRequest.url,
    })),
    {
      header: true,
      columns: [
        "prNumber",
        "title",
        "status",
        "author",
        "branch",
        "sessionsCount",
        "totalTokens",
        "estimatedCostUsd",
        "changedFiles",
        "additions",
        "deletions",
        "costPerChangedFile",
        "costPer100LinesChanged",
        "attributionConfidence",
        "url",
      ],
    },
  );
}
