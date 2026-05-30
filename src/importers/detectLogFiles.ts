import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir: string, output: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, output);
      continue;
    }
    if (entry.isFile() && (full.endsWith(".jsonl") || full.endsWith(".json"))) {
      output.push(full);
    }
  }
}

export function detectLogFiles(paths: string[]): string[] {
  const output: string[] = [];
  for (const path of paths) {
    if (!existsSync(path)) continue;
    const stat = statSync(path);
    if (stat.isFile()) {
      if (path.endsWith(".jsonl") || path.endsWith(".json")) output.push(path);
      continue;
    }
    walk(path, output);
  }
  return output;
}
