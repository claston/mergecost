import { stringify } from "csv-stringify/sync";
import type { ScanReport } from "../domain/Report.js";

export function renderCsvReport(report: ScanReport): string {
  const rows = report.groups.map((group) => ({
    repoName: group.repoName,
    branch: group.branch,
    sessionsCount: group.sessionsCount,
    totalTokens: group.totalTokens,
    estimatedCostUsd: group.estimatedCostUsd.toFixed(2),
    providers: Object.entries(group.providers)
      .map(([provider, count]) => `${provider}=${count}`)
      .join(","),
    firstSessionAt: group.firstSessionAt,
    lastSessionAt: group.lastSessionAt,
  }));

  return stringify(rows, {
    header: true,
    columns: [
      "repoName",
      "branch",
      "sessionsCount",
      "totalTokens",
      "estimatedCostUsd",
      "providers",
      "firstSessionAt",
      "lastSessionAt",
    ],
  });
}
