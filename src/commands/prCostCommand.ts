import { existsSync } from "node:fs";
import { basename, extname } from "node:path";
import { Command } from "commander";
import { calculateSessionTotals } from "../services/calculateCosts.js";
import { parseJsonSessions } from "../parsers/parseJsonSessions.js";
import { parseCsvSessions } from "../parsers/parseCsvSessions.js";
import { AppError } from "../errors/AppError.js";
import { parseSinceToDate } from "../utils/parseSince.js";
import { filterSessionsSince } from "../services/filterSessions.js";
import { parseRepositorySlug } from "../github/parseRepositorySlug.js";
import { GitHubRestClient } from "../github/GitHubRestClient.js";
import { attributeSessionsToPullRequests } from "../attribution/attributeSessionsToPullRequests.js";
import { calculatePullRequestCosts } from "../attribution/calculatePullRequestCosts.js";
import { buildPRCostReport } from "../attribution/buildPRCostReport.js";
import { renderPRCostTextReport } from "../renderers/renderPRCostTextReport.js";
import { renderPRCostJsonReport } from "../renderers/renderPRCostJsonReport.js";
import { renderPRCostCsvReport } from "../renderers/renderPRCostCsvReport.js";
import { renderPRCostMarkdownReport } from "../renderers/renderPRCostMarkdownReport.js";
import { writeOutputFile } from "../utils/fileOutput.js";
import { resolveDefaultOutputPath } from "../output/resolveDefaultOutputPath.js";
import { loadConfig } from "../config/loadConfig.js";
import { readGitEvents } from "../git-events/readGitEvents.js";

type OutputFormat = "text" | "json" | "csv" | "markdown";

function normalizeRepoCandidate(value: string): string {
  return value.replace(/\\/g, "/").trim().toLowerCase();
}

function sessionBelongsToRepo(session: { repoName?: string; repoPath?: string }, owner: string, repo: string): boolean {
  const expectedFull = `${owner}/${repo}`.toLowerCase();
  const expectedShort = repo.toLowerCase();
  const repoHints = [
    session.repoName,
    session.repoPath ? basename(session.repoPath) : undefined,
  ].filter((value): value is string => Boolean(value && value.trim()));

  if (!repoHints.length) {
    return true;
  }

  return repoHints.some((hint) => {
    const normalized = normalizeRepoCandidate(hint);
    return (
      normalized === expectedFull ||
      normalized === expectedShort ||
      normalized.endsWith(`/${expectedShort}`)
    );
  });
}

function parseInputSessions(inputPath: string) {
  if (!existsSync(inputPath)) {
    throw new AppError(`Input file not found: ${inputPath}`);
  }
  const extension = extname(inputPath).toLowerCase();
  if (extension === ".json") return parseJsonSessions(inputPath);
  if (extension === ".csv") return parseCsvSessions(inputPath);
  throw new AppError("Unsupported input file format. Use .json or .csv.");
}

export function registerPRCostCommand(program: Command): void {
  program
    .command("pr-cost")
    .description("Analyze AI cost by GitHub pull request")
    .requiredOption("--input <path>", "Path to JSON or CSV input file")
    .option("--repo <owner/repo>", "GitHub repository")
    .option("--since <period>", "Period like 7d, 14d, 30d or 90d")
    .option("--github-token <token>", "GitHub token")
    .option("--format <format>", "Output format: text, json, csv or markdown", "text")
    .option("--output <path>", "Write output to file")
    .option("--git-events <path>", "Path to git-events.jsonl metadata file")
    .option("--no-include-open", "Exclude open PRs")
    .option("--no-include-closed", "Exclude closed-unmerged PRs")
    .action(
      async (options: {
        input: string;
        repo?: string;
        since?: string;
        githubToken?: string;
        format: OutputFormat;
        output?: string;
        gitEvents?: string;
        includeOpen: boolean;
        includeClosed: boolean;
      }) => {
        const acceptedFormats: OutputFormat[] = ["text", "json", "csv", "markdown"];
        if (!acceptedFormats.includes(options.format)) {
          throw new AppError("Invalid --format value. Use text, json, csv or markdown.");
        }
        const config = loadConfig();
        const repoSlug = options.repo ?? config.github?.repo;
        if (!repoSlug) {
          throw new AppError("Missing required option: --repo <owner/repo>");
        }
        const since = options.since ?? config.defaultSince ?? "30d";
        const token = options.githubToken ?? process.env.GITHUB_TOKEN;
        if (!token) {
          throw new AppError("GitHub token not found. Provide --github-token or set GITHUB_TOKEN.");
        }

        const { owner, repo } = parseRepositorySlug(repoSlug);
        const sinceDate = parseSinceToDate(since);
        const sessions = filterSessionsSince(
          parseInputSessions(options.input).map(calculateSessionTotals),
          sinceDate,
        );
        const scopedSessions = sessions.filter((session) => sessionBelongsToRepo(session, owner, repo));
        const excludedRepoSessions = sessions.length - scopedSessions.length;

        const client = new GitHubRestClient(token);
        const pullRequests = await client.listPullRequests({
          owner,
          repo,
          since: sinceDate,
          includeOpen: options.includeOpen,
          includeClosed: options.includeClosed,
        });

        const warnings: string[] = [];
        if (!pullRequests.length) {
          warnings.push(`No pull requests found for ${owner}/${repo} in the selected period.`);
        }
        if (excludedRepoSessions > 0) {
          warnings.push(
            `Warning: ${excludedRepoSessions} sessions were excluded because they appear to belong to another repository.`,
          );
        }
        const noBranchCount = scopedSessions.filter((s) => !s.branch).length;
        if (noBranchCount > 0) {
          warnings.push(
            "Warning: some sessions do not have branch information and may not be attributed accurately.",
          );
        }

        const gitEventsPath = options.gitEvents ?? "./.mergecost/git-events.jsonl";
        const gitEvents = readGitEvents(gitEventsPath);
        if (gitEvents.length === 0) {
          warnings.push(
            `Warning: no git events found at ${gitEventsPath}. Run mergecost init-hooks for better attribution.`,
          );
        }

        const attribution = attributeSessionsToPullRequests(scopedSessions, pullRequests, gitEvents);
        if (attribution.unassignedSessions.length > 0) {
          warnings.push(
            `Warning: ${attribution.unassignedSessions.length} sessions could not be attributed to a pull request.`,
          );
        }

        const prCosts = calculatePullRequestCosts(pullRequests, attribution.matches);
        const report = buildPRCostReport({
          repository: `${owner}/${repo}`,
          since,
          sessions: scopedSessions,
          pullRequestCosts: prCosts,
          unassignedSessions: attribution.unassignedSessions,
          excludedRepoSessions,
          warnings,
        });

        const output =
          options.format === "text"
            ? renderPRCostTextReport(report)
            : options.format === "json"
              ? renderPRCostJsonReport(report)
              : options.format === "csv"
                ? renderPRCostCsvReport(report)
                : renderPRCostMarkdownReport(report);

        const outputPath = resolveDefaultOutputPath({
          command: "pr-cost",
          format: options.format,
          output: options.output,
        });
        if (outputPath) {
          writeOutputFile(outputPath, output);
          process.stdout.write(`Wrote ${outputPath}\n`);
          return;
        }
        process.stdout.write(`${output}\n`);
      },
    );
}
