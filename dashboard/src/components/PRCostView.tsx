import { useMemo, useState } from "react";
import type { PRCostReport } from "../domain/types";
import { formatCurrency, formatNumber } from "../services/formatters";
import { buildDashboardInsights } from "../services/buildDashboardInsights";

export function PRCostView({ report }: { report: PRCostReport }) {
  const [status, setStatus] = useState<"all" | "merged" | "open" | "closed_unmerged">("all");
  const [confidence, setConfidence] = useState<"all" | "high" | "medium" | "low" | "none">("all");
  const [author, setAuthor] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number | undefined>();

  const authors = useMemo(
    () => Array.from(new Set(report.pullRequests.map((p) => p.pullRequest.authorLogin))).sort(),
    [report.pullRequests],
  );
  const insights = useMemo(() => buildDashboardInsights(report), [report]);
  const filtered = useMemo(() => {
    return report.pullRequests
      .filter((p) => status === "all" || p.pullRequest.status === status)
      .filter((p) => confidence === "all" || p.attributionConfidence === confidence)
      .filter((p) => author === "all" || p.pullRequest.authorLogin === author)
      .filter((p) => {
        const q = search.toLowerCase().trim();
        if (!q) return true;
        return (
          p.pullRequest.title.toLowerCase().includes(q) ||
          p.pullRequest.headBranch.toLowerCase().includes(q) ||
          p.pullRequest.authorLogin.toLowerCase().includes(q) ||
          String(p.pullRequest.number).includes(q)
        );
      })
      .sort((a, b) => b.estimatedCostUsd - a.estimatedCostUsd);
  }, [report.pullRequests, status, confidence, author, search]);

  const selectedPr = filtered.find((p) => p.pullRequest.number === selected);
  const attributionCoverage =
    report.attributionCoveragePercent ??
    (report.totalSessions > 0 ? (report.totalSessions - report.unassignedSessions) / report.totalSessions * 100 : 0);
  const assignedCostShare =
    report.assignedCostSharePercent ??
    (report.totalEstimatedCostUsd > 0
      ? report.assignedEstimatedCostUsd / report.totalEstimatedCostUsd * 100
      : 0);

  return (
    <section>
      <h1>MergeCost Dashboard</h1>
      <p>Repo: {report.repository}</p>
      <p>Total AI spend: {formatCurrency(report.totalEstimatedCostUsd)}</p>
      <p>Cost per merged PR: {formatCurrency(report.costPerMergedPr)}</p>
      <p>Unmerged AI spend: {formatCurrency(report.unmergedAiSpend)}</p>
      <p>Assigned/Unassigned: {formatCurrency(report.assignedEstimatedCostUsd)} / {formatCurrency(report.unassignedEstimatedCostUsd)}</p>
      <p>Attribution coverage (sessions): {attributionCoverage.toFixed(1)}%</p>
      <p>Assigned share of spend: {assignedCostShare.toFixed(1)}%</p>
      {typeof report.excludedRepoSessions === "number" && report.excludedRepoSessions > 0 && (
        <p>Excluded sessions from other repos: {formatNumber(report.excludedRepoSessions)}</p>
      )}
      <p>Sessions: {formatNumber(report.totalSessions)}</p>
      <p>Pull Requests: {formatNumber(report.pullRequests.length)}</p>

      {insights.length > 0 && (
        <div>
          <h3>Insights</h3>
          <ul>{insights.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
      )}

      <div>
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="all">All status</option>
          <option value="merged">Merged</option>
          <option value="open">Open</option>
          <option value="closed_unmerged">Closed without merge</option>
        </select>
        <select value={confidence} onChange={(e) => setConfidence(e.target.value as typeof confidence)}>
          <option value="all">All confidence</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="none">None</option>
        </select>
        <select value={author} onChange={(e) => setAuthor(e.target.value)}>
          <option value="all">All authors</option>
          {authors.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <input placeholder="Search title/branch/author/pr" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <table>
        <thead>
          <tr>
            <th>PR</th><th>Title</th><th>Status</th><th>Author</th><th>Branch</th><th>AI spend</th><th>Tokens</th><th>Sessions</th><th>Files</th><th>Confidence</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((p) => (
            <tr key={p.pullRequest.number} onClick={() => setSelected(p.pullRequest.number)}>
              <td>#{p.pullRequest.number}</td>
              <td>{p.pullRequest.title}</td>
              <td>{p.pullRequest.status}</td>
              <td>{p.pullRequest.authorLogin}</td>
              <td>{p.pullRequest.headBranch}</td>
              <td>{formatCurrency(p.estimatedCostUsd)}</td>
              <td>{formatNumber(p.totalTokens)}</td>
              <td>{p.sessionsCount}</td>
              <td>{p.pullRequest.changedFiles}</td>
              <td>{p.attributionConfidence}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {selectedPr && (
        <aside>
          <h3>PR #{selectedPr.pullRequest.number} - {selectedPr.pullRequest.title}</h3>
          <p>Status: {selectedPr.pullRequest.status}</p>
          <p>Branch: {selectedPr.pullRequest.headBranch}</p>
          <p>AI spend: {formatCurrency(selectedPr.estimatedCostUsd)}</p>
          <p>Tokens: {formatNumber(selectedPr.totalTokens)}</p>
          <a href={selectedPr.pullRequest.url} target="_blank" rel="noreferrer">Open PR in GitHub</a>
        </aside>
      )}
    </section>
  );
}
