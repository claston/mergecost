import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { homedir } from "node:os";
import { Command } from "commander";
import { AppError } from "../errors/AppError.js";
import { parseSinceToDate } from "../utils/parseSince.js";
import { importCodexUsageLedger } from "../ledger/importCodexUsageLedger.js";
import { readUsageLedger } from "../ledger/readUsageLedger.js";

export function registerLedgerImportCodexCommand(program: Command): void {
  program
    .command("ledger-import-codex")
    .description("Import Codex rollout logs into usage ledger JSONL")
    .option("--source-path <path>", "Path to Codex sessions directory")
    .option("--developer <id>", "Developer identifier", process.env.USER ?? "unknown")
    .option("--output <path>", "Usage ledger output path", ".mergecost/usage-ledger.jsonl")
    .option("--since <period>", "Period like 1d, 7d, 14d, 30d or 90d")
    .option("--dry-run", "Show import stats without writing output", false)
    .action(
      (options: {
        sourcePath?: string;
        developer: string;
        output: string;
        since?: string;
        dryRun: boolean;
      }) => {
        const sourcePath = options.sourcePath ?? `${homedir()}/.codex/sessions`;
        if (!existsSync(sourcePath)) {
          throw new AppError(`Source path not found: ${sourcePath}`);
        }
        const since = options.since ? parseSinceToDate(options.since) : undefined;
        const existing = readUsageLedger(options.output);
        const existingEventIds = new Set(existing.map((event) => event.eventId));
        const result = importCodexUsageLedger({
          sourcePath,
          developerId: options.developer,
          since,
          existingEventIds,
        });
        if (!options.dryRun && result.events.length > 0) {
          mkdirSync(dirname(resolve(options.output)), { recursive: true });
          const payload = `${result.events.map((event) => JSON.stringify(event)).join("\n")}\n`;
          appendFileSync(options.output, payload, "utf8");
        }
        process.stdout.write(`Source path: ${sourcePath}\n`);
        process.stdout.write(`Files scanned: ${result.filesScanned}\n`);
        process.stdout.write(`Imported events: ${result.events.length}\n`);
        process.stdout.write(`Skipped: ${result.skipped}\n`);
        process.stdout.write(`Ledger: ${options.output}\n`);
      },
    );
}
