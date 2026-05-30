import { existsSync } from "node:fs";
import { Command } from "commander";
import type { AgentLogSource } from "../importers/AgentLogImporter.js";
import { ImporterRegistry } from "../importers/ImporterRegistry.js";
import { GenericJsonlImporter } from "../importers/GenericJsonlImporter.js";
import { ClaudeCodeImporter } from "../importers/ClaudeCodeImporter.js";
import { CodexImporter } from "../importers/CodexImporter.js";
import { AppError } from "../errors/AppError.js";
import { parseSinceToDate } from "../utils/parseSince.js";
import { writeSessionsJson } from "../writers/writeSessionsJson.js";
import { writeSessionsCsv } from "../writers/writeSessionsCsv.js";
import { renderImportReportText } from "../renderers/renderImportReportText.js";
import type { ImportReport } from "../domain/ImportReport.js";
import { sanitizeRawRecord } from "../importers/sanitizeRawRecord.js";
import { resolveDefaultOutputPath } from "../output/resolveDefaultOutputPath.js";
import { loadConfig } from "../config/loadConfig.js";

function buildRegistry(): ImporterRegistry {
  const registry = new ImporterRegistry();
  registry.register(new GenericJsonlImporter());
  registry.register(new ClaudeCodeImporter());
  registry.register(new CodexImporter());
  return registry;
}

export function registerImportCommand(program: Command): void {
  program
    .command("import")
    .description("Import AI agent logs into normalized sessions")
    .requiredOption("--source <source>", "Source: claude-code, codex, generic-jsonl")
    .option("--source-path <path>", "Manual path to logs")
    .option("--output <path>", "Output file path")
    .option("--format <format>", "Output format: json or csv", "json")
    .option("--since <period>", "Period like 7d, 14d, 30d or 90d")
    .option("--use-git-context", "Reserved for enrichment in later phases", false)
    .option("--dry-run", "Show report without writing output", false)
    .option("--include-raw", "Reserved debug metadata flag", false)
    .action(
      async (options: {
        source: AgentLogSource;
        sourcePath?: string;
        output?: string;
        format: "json" | "csv";
        since?: string;
        useGitContext: boolean;
        dryRun: boolean;
        includeRaw: boolean;
      }) => {
        if (!["json", "csv"].includes(options.format)) {
          throw new AppError("Invalid --format value. Use json or csv.");
        }
        const config = loadConfig();
        const since = options.since ?? config.defaultSince ?? "30d";
        if (options.sourcePath && !existsSync(options.sourcePath)) {
          throw new AppError(`Source path not found: ${options.sourcePath}`);
        }
        const registry = buildRegistry();
        const importer = registry.get(options.source);
        const sinceDate = parseSinceToDate(since);
        const result = await importer.import({
          source: options.source,
          sourcePath: options.sourcePath,
          since: sinceDate,
          useGitContext: options.useGitContext,
          includeRaw: options.includeRaw,
        });

        if (result.sessionsImported === 0) {
          const skippedSummary = Object.entries(result.skippedReasons)
            .map(([reason, count]) => `${reason}=${count}`)
            .join(", ");
          throw new AppError(
            `No importable AI sessions found. Check the source path or log format.${skippedSummary ? ` Skipped reasons: ${skippedSummary}.` : ""}`,
          );
        }

        if (options.includeRaw) {
          sanitizeRawRecord({ warnings: ["raw metadata sanitized"] });
          result.warnings.push("Warning: raw metadata was sanitized. Sensitive fields were removed.");
        }

        const outputPath = options.dryRun
          ? undefined
          : resolveDefaultOutputPath({
              command: "import",
              format: options.format,
              output: options.output,
            });

        if (!options.dryRun && outputPath) {
          if (options.format === "json") writeSessionsJson(outputPath, result.sessions);
          else writeSessionsCsv(outputPath, result.sessions);
          process.stdout.write(`Wrote ${outputPath}\n`);
        }

        const report: ImportReport = {
          generatedAt: new Date().toISOString(),
          source: result.source,
          sourcePaths: result.sourcePaths,
          filesScanned: result.filesScanned,
          recordsScanned: result.recordsScanned,
          sessionsImported: result.sessionsImported,
          sessionsSkipped: result.sessionsSkipped,
          outputPath,
          dryRun: options.dryRun,
          warnings: result.warnings,
          skippedReasons: result.skippedReasons,
        };

        process.stdout.write(`${renderImportReportText(report)}\n`);
      },
    );
}
