import type { ImportReport } from "../domain/ImportReport.js";

export function renderImportReportText(report: ImportReport): string {
  const lines = [
    "MergeCost Import Report",
    "",
    `Source: ${report.source}`,
    `Files scanned: ${report.filesScanned}`,
    `Records scanned: ${report.recordsScanned}`,
    `Sessions imported: ${report.sessionsImported}`,
    `Sessions skipped: ${report.sessionsSkipped}`,
  ];
  lines.push(report.dryRun ? "Dry run: no output file written." : `Output: ${report.outputPath}`);
  if (report.warnings.length) {
    lines.push("", "Warnings:");
    for (const warning of report.warnings) lines.push(`- ${warning}`);
  }
  return lines.join("\n");
}
