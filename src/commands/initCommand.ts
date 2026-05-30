import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { Command } from "commander";
import { AppError } from "../errors/AppError.js";

const DEFAULT_CONFIG = {
  defaultSince: "14d",
  defaultOutputDir: ".mergecost",
  github: {
    repo: "",
    tokenEnv: "GITHUB_TOKEN",
  },
  dashboard: {
    port: 4317,
    open: true,
  },
  privacy: {
    metadataOnly: true,
    telemetry: false,
  },
};

const DEMO_JSONL = [
  '{"id":"demo_001","provider":"codex","repoName":"demo-repo","branch":"feature/demo","startedAt":"2026-05-20T10:00:00Z","inputTokens":1000,"outputTokens":500}',
  '{"id":"demo_002","provider":"claude_code","repoName":"demo-repo","branch":"feature/demo","startedAt":"2026-05-20T11:00:00Z","totalTokens":5000,"estimatedCostUsd":0.02}',
].join("\n");

export function registerInitCommand(program: Command): void {
  program
    .command("init")
    .description("Create .mergecost workspace and config file")
    .option("--force", "Overwrite .mergecostrc if it exists", false)
    .action((options: { force: boolean }) => {
      mkdirSync(".mergecost", { recursive: true });
      if (!existsSync(".mergecost/demo-normalized.jsonl")) {
        writeFileSync(".mergecost/demo-normalized.jsonl", `${DEMO_JSONL}\n`, "utf8");
      }
      if (existsSync(".mergecostrc") && !options.force) {
        throw new AppError(".mergecostrc already exists. Use --force to overwrite.");
      }
      writeFileSync(".mergecostrc", `${JSON.stringify(DEFAULT_CONFIG, null, 2)}\n`, "utf8");
      process.stdout.write("Created .mergecostrc\n\n");
      process.stdout.write("Next steps:\n");
      process.stdout.write(
        "1. Import sessions:\n   mergecost import --source claude-code --output ./.mergecost/sessions.json\n\n",
      );
      process.stdout.write(
        "Quick test (works in any project):\n   mergecost import --source generic-jsonl --source-path ./.mergecost/demo-normalized.jsonl\n\n",
      );
      process.stdout.write(
        "2. Analyze by branch:\n   mergecost scan --input ./.mergecost/sessions.json\n\n",
      );
      process.stdout.write(
        "3. Analyze by PR:\n   mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo\n",
      );
      process.stdout.write(
        "\nOptional (recommended for better attribution):\n   mergecost init-hooks\n",
      );
    });
}
