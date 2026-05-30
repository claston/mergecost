import type { ScanReport } from "../domain/Report.js";

export function renderJsonReport(report: ScanReport): string {
  return JSON.stringify(report, null, 2);
}
