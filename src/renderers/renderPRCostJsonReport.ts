import type { PRCostReport } from "../domain/PRCostReport.js";

export function renderPRCostJsonReport(report: PRCostReport): string {
  return JSON.stringify(report, null, 2);
}
