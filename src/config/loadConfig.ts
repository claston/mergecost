import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export interface MergeCostConfig {
  defaultSince?: string;
  defaultOutputDir?: string;
  github?: {
    repo?: string;
    tokenEnv?: string;
  };
  dashboard?: {
    port?: number;
    open?: boolean;
  };
}

export function findConfigFile(startDir = process.cwd()): string | null {
  let current = resolve(startDir);
  while (true) {
    const candidate = join(current, ".mergecostrc");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}

export function loadConfig(startDir = process.cwd()): MergeCostConfig {
  const file = findConfigFile(startDir);
  if (!file) return {};
  try {
    return JSON.parse(readFileSync(file, "utf8")) as MergeCostConfig;
  } catch {
    return {};
  }
}
