import { Command } from "commander";
import { ChildProcessGitCommandRunner } from "../git/ChildProcessGitCommandRunner.js";
import { GitContextService } from "../git/GitContextService.js";
import { parseSinceToDate } from "../utils/parseSince.js";
import { renderGitInfoText } from "../renderers/renderGitInfoText.js";
import { AppError } from "../errors/AppError.js";

export function registerGitInfoCommand(program: Command): void {
  program
    .command("git-info")
    .description("Show local Git context")
    .option("--base <branch>", "Base branch override")
    .option("--since <period>", "Period like 14d", "14d")
    .option("--format <format>", "Output format: text or json", "text")
    .action(async (options: { base?: string; since: string; format: "text" | "json" }) => {
      if (!["text", "json"].includes(options.format)) {
        throw new AppError("Invalid --format value. Use text or json.");
      }
      const sinceDate = parseSinceToDate(options.since);
      const days = Math.round((Date.now() - sinceDate.getTime()) / (1000 * 60 * 60 * 24));
      const service = new GitContextService(new ChildProcessGitCommandRunner());
      const context = await service.getContext(days, options.base);
      if (!context.isGitRepository) {
        throw new AppError("Not inside a Git repository.");
      }
      if (options.format === "json") {
        process.stdout.write(`${JSON.stringify(context, null, 2)}\n`);
        return;
      }
      process.stdout.write(`${renderGitInfoText(context)}\n`);
    });
}
