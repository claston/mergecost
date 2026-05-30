import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type CommandName = "import" | "scan" | "pr-cost";

export function resolveDefaultOutputPath(args: {
  command: CommandName;
  format: string;
  output?: string;
}): string | undefined {
  if (args.output) {
    ensureParentDir(args.output);
    return args.output;
  }

  const baseDir = ".mergecost";
  if (args.command === "import") {
    const ext = args.format === "csv" ? "csv" : "json";
    const path = `${baseDir}/sessions.${ext}`;
    ensureParentDir(path);
    return path;
  }
  if (args.command === "scan" && args.format === "json") {
    const path = `${baseDir}/scan-report.json`;
    ensureParentDir(path);
    return path;
  }
  if (args.command === "pr-cost" && args.format === "json") {
    const path = `${baseDir}/pr-cost-report.json`;
    ensureParentDir(path);
    return path;
  }
  return undefined;
}

function ensureParentDir(path: string): void {
  const dir = dirname(resolve(path));
  mkdirSync(dir, { recursive: true });
}
