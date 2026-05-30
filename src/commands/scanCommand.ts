import { existsSync } from "node:fs";
import { extname } from "node:path";
import { Command } from "commander";
import { AppError } from "../errors/AppError.js";
import { parseJsonSessions } from "../parsers/parseJsonSessions.js";
import { parseCsvSessions } from "../parsers/parseCsvSessions.js";
import { calculateSessionTotals } from "../services/calculateCosts.js";
import { parseSinceToDate } from "../utils/parseSince.js";
import { filterSessionsSince } from "../services/filterSessions.js";
import { buildScanReport } from "../services/aggregateSessions.js";
import { renderTextReport } from "../renderers/renderTextReport.js";
import { renderJsonReport } from "../renderers/renderJsonReport.js";
import { renderCsvReport } from "../renderers/renderCsvReport.js";
import { renderMarkdownReport } from "../renderers/renderMarkdownReport.js";
import { writeOutputFile } from "../utils/fileOutput.js";
import { ChildProcessGitCommandRunner } from "../git/ChildProcessGitCommandRunner.js";
import { GitContextService } from "../git/GitContextService.js";
import { enrichSessionsWithGitContext } from "../services/enrichSessionsWithGitContext.js";
import { validateSessionsForScan } from "../services/validateSessions.js";
import { resolveDefaultOutputPath } from "../output/resolveDefaultOutputPath.js";
import { loadConfig } from "../config/loadConfig.js";

type OutputFormat = "text" | "json" | "csv" | "markdown";

function parseInputSessions(inputPath: string) {
  if (!existsSync(inputPath)) {
    throw new AppError(`Input file not found: ${inputPath}`);
  }

  const extension = extname(inputPath).toLowerCase();
  if (extension === ".json") {
    return parseJsonSessions(inputPath);
  }
  if (extension === ".csv") {
    return parseCsvSessions(inputPath);
  }

  throw new AppError("Unsupported input file format. Use .json or .csv.");
}

function renderByFormat(format: OutputFormat, reportText: ReturnType<typeof buildScanReport>): string {
  switch (format) {
    case "text":
      return renderTextReport(reportText);
    case "json":
      return renderJsonReport(reportText);
    case "csv":
      return renderCsvReport(reportText);
    case "markdown":
      return renderMarkdownReport(reportText);
    default:
      throw new AppError("Invalid --format value. Use text, json, csv or markdown.");
  }
}

export function registerScanCommand(program: Command): void {
  program
    .command("scan")
    .description("Analyze AI cost by repo and branch")
    .requiredOption("--input <path>", "Path to JSON or CSV input file")
    .option("--since <period>", "Period like 7d, 14d, 30d or 90d")
    .option("--format <format>", "Output format: text, json, csv or markdown", "text")
    .option("--use-git-context", "Infer missing repo/branch from local Git context")
    .option("--base <branch>", "Base branch for git diff and context")
    .option("--output <path>", "Write output to file")
    .action(async (options: {
      input: string;
      since?: string;
      format: OutputFormat;
      output?: string;
      useGitContext?: boolean;
      base?: string;
    }) => {
      const acceptedFormats: OutputFormat[] = ["text", "json", "csv", "markdown"];
      if (!acceptedFormats.includes(options.format)) {
        throw new AppError("Invalid --format value. Use text, json, csv or markdown.");
      }
      const config = loadConfig();
      const since = options.since ?? config.defaultSince ?? "30d";

      const sinceDate = parseSinceToDate(since);
      let sessions = parseInputSessions(options.input);
      let gitContextSummary = undefined;

      if (options.useGitContext) {
        const days = Math.round((Date.now() - sinceDate.getTime()) / (1000 * 60 * 60 * 24));
        const service = new GitContextService(new ChildProcessGitCommandRunner());
        const gitContext = await service.getContext(days, options.base);

        if (!gitContext.isGitRepository) {
          process.stderr.write(
            "Warning: Not inside a Git repository. Sessions will not be enriched with Git context.\n",
          );
        } else {
          sessions = enrichSessionsWithGitContext(sessions, gitContext);
          gitContextSummary = {
            repoName: gitContext.repoName,
            repoRoot: gitContext.repoRoot,
            currentBranch: gitContext.currentBranch,
            baseBranch: gitContext.baseBranch,
            recentCommitsCount: gitContext.recentCommitsCount,
            changedFiles: gitContext.changedFiles,
            additions: gitContext.additions,
            deletions: gitContext.deletions,
            warnings: gitContext.warnings,
          };
        }
      }

      sessions = validateSessionsForScan(sessions).map(calculateSessionTotals);
      const filtered = filterSessionsSince(sessions, sinceDate);
      const report = buildScanReport(filtered, since, gitContextSummary);
      const output = renderByFormat(options.format, report);

      const outputPath = resolveDefaultOutputPath({
        command: "scan",
        format: options.format,
        output: options.output,
      });
      if (outputPath) {
        writeOutputFile(outputPath, output);
        process.stdout.write(`Wrote ${outputPath}\n`);
        return;
      }
      process.stdout.write(`${output}\n`);
    });
}
