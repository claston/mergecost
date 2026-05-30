import { Command } from "commander";
import { AppError } from "../errors/AppError.js";
import { readUsageLedger } from "../ledger/readUsageLedger.js";
import {
  buildUsageLedgerReport,
  type LedgerGroupField,
  type UsageLedgerReport,
} from "../ledger/buildUsageLedgerReport.js";
import { writeOutputFile } from "../utils/fileOutput.js";
import { renderUsageLedgerTextReport } from "../renderers/renderUsageLedgerTextReport.js";
import { renderUsageLedgerJsonReport } from "../renderers/renderUsageLedgerJsonReport.js";
import { renderUsageLedgerCsvReport } from "../renderers/renderUsageLedgerCsvReport.js";
import { renderUsageLedgerMarkdownReport } from "../renderers/renderUsageLedgerMarkdownReport.js";
import { parseSinceToDate } from "../utils/parseSince.js";

type OutputFormat = "text" | "json" | "csv" | "markdown";

const ALLOWED_GROUP_FIELDS: LedgerGroupField[] = [
  "developer",
  "repo",
  "project",
  "model",
  "day",
  "provider",
  "tool",
  "costCenter",
  "client",
];

function parseGroupBy(input: string): LedgerGroupField[] {
  const fields = input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean) as LedgerGroupField[];
  if (!fields.length) return ["repo"];
  for (const field of fields) {
    if (!ALLOWED_GROUP_FIELDS.includes(field)) {
      throw new AppError(`Invalid group field: ${field}`);
    }
  }
  return fields;
}

function parseDateRange(period?: string, from?: string, to?: string): {
  fromDate: Date;
  toDate: Date;
  label: string;
} {
  const now = new Date();
  if (from || to) {
    const fromDate = from ? new Date(`${from}T00:00:00.000Z`) : new Date("1970-01-01T00:00:00.000Z");
    const toDate = to ? new Date(`${to}T23:59:59.999Z`) : now;
    return { fromDate, toDate, label: `${from ?? "all"}..${to ?? "today"}` };
  }
  if (!period || period === "7d" || period === "14d" || period === "30d" || period === "90d") {
    const since = parseSinceToDate(period ?? "7d", now);
    return { fromDate: since, toDate: now, label: period ?? "7d" };
  }
  if (period === "today") {
    const fromDate = new Date(now);
    fromDate.setUTCHours(0, 0, 0, 0);
    return { fromDate, toDate: now, label: "today" };
  }
  if (period === "month") {
    const fromDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    return { fromDate, toDate: now, label: "month" };
  }
  throw new AppError("Invalid period. Use today, 7d, 14d, 30d, 90d or month.");
}

function render(format: OutputFormat, report: UsageLedgerReport): string {
  if (format === "text") return renderUsageLedgerTextReport(report);
  if (format === "json") return renderUsageLedgerJsonReport(report);
  if (format === "csv") return renderUsageLedgerCsvReport(report);
  return renderUsageLedgerMarkdownReport(report);
}

export function registerLedgerReportCommand(program: Command): void {
  program
    .command("ledger-report")
    .description("Generate usage ledger report by repo/project/developer/model/day")
    .option("--input <path>", "Usage ledger jsonl path", ".mergecost/usage-ledger.jsonl")
    .option("--period <period>", "today, 7d, 14d, 30d, 90d or month", "7d")
    .option("--from <date>", "Start date YYYY-MM-DD")
    .option("--to <date>", "End date YYYY-MM-DD")
    .option("--group-by <fields>", "Comma-separated fields", "repo")
    .option("--cost-profile <id>", "Cost profile id", "plus-20-usd")
    .option("--format <format>", "text, json, csv or markdown", "text")
    .option("--output <path>", "Write report to file")
    .action(
      (options: {
        input: string;
        period: string;
        from?: string;
        to?: string;
        groupBy: string;
        costProfile: string;
        format: OutputFormat;
        output?: string;
      }) => {
        const acceptedFormats: OutputFormat[] = ["text", "json", "csv", "markdown"];
        if (!acceptedFormats.includes(options.format)) {
          throw new AppError("Invalid --format value. Use text, json, csv or markdown.");
        }
        const events = readUsageLedger(options.input);
        if (!events.length) {
          throw new AppError("Usage ledger is empty. Run `mergecost ledger-import-codex` first.");
        }
        const groupBy = parseGroupBy(options.groupBy);
        const range = parseDateRange(options.period, options.from, options.to);
        const filtered = events.filter((event) => {
          const when = new Date(event.usageStartedAt);
          return when >= range.fromDate && when <= range.toDate;
        });
        const report = buildUsageLedgerReport({
          events: filtered,
          groupBy,
          periodLabel: range.label,
          costProfile: options.costProfile,
        });
        const output = render(options.format, report);
        if (options.output) {
          writeOutputFile(options.output, output);
          process.stdout.write(`Wrote ${options.output}\n`);
          return;
        }
        process.stdout.write(`${output}\n`);
      },
    );
}
