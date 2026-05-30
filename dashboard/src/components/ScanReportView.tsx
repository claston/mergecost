import type { ScanReport } from "../domain/types";
import { formatCurrency, formatNumber } from "../services/formatters";

export function ScanReportView({ report }: { report: ScanReport }) {
  return (
    <section>
      <h1>MergeCost Dashboard</h1>
      <p>Total AI spend: {formatCurrency(report.totalEstimatedCostUsd)}</p>
      <p>Total tokens: {formatNumber(report.totalTokens)}</p>
      <p>Total sessions: {formatNumber(report.totalSessions)}</p>
      <p>This is a branch-level report. Generate pr-cost JSON to see AI cost per pull request.</p>
      <table>
        <thead>
          <tr><th>Repo</th><th>Branch</th><th>AI spend</th><th>Tokens</th><th>Sessions</th><th>Providers</th></tr>
        </thead>
        <tbody>
          {report.groups.map((g) => (
            <tr key={`${g.repoName}-${g.branch}`}>
              <td>{g.repoName}</td>
              <td>{g.branch}</td>
              <td>{formatCurrency(g.estimatedCostUsd)}</td>
              <td>{formatNumber(g.totalTokens)}</td>
              <td>{g.sessionsCount}</td>
              <td>{Object.entries(g.providers).map(([k, v]) => `${k}=${v}`).join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
