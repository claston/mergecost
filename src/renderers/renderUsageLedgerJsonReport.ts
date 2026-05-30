import type { UsageLedgerReport } from "../ledger/buildUsageLedgerReport.js";

export function renderUsageLedgerJsonReport(report: UsageLedgerReport): string {
  return JSON.stringify(report, null, 2);
}
