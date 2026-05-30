import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { findConfigFile } from "../config/loadConfig.js";

export function checkNodeVersion(): { ok: boolean; message: string } {
  const major = Number(process.versions.node.split(".")[0] ?? 0);
  return major >= 20
    ? { ok: true, message: `Node.js version: ${process.versions.node}` }
    : { ok: false, message: `Node.js version ${process.versions.node} is not supported (need >=20)` };
}

export function checkGitAvailable(): { ok: boolean; message: string } {
  const result = spawnSync("git", ["--version"], { encoding: "utf8" });
  return result.status === 0
    ? { ok: true, message: "Git available" }
    : { ok: false, message: "Git not available" };
}

export function checkGitRepository(): { ok: boolean; message: string } {
  const result = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], { encoding: "utf8" });
  return result.status === 0 && result.stdout.trim() === "true"
    ? { ok: true, message: "Git repository detected" }
    : { ok: false, message: "Not inside a Git repository" };
}

export function checkConfigFile(): { ok: boolean; message: string } {
  const file = findConfigFile();
  return file ? { ok: true, message: `Config file: ${file}` } : { ok: false, message: "Config file not found (.mergecostrc)" };
}

export function checkOutputDirectory(): { ok: boolean; message: string } {
  return existsSync(".mergecost")
    ? { ok: true, message: "Output directory: .mergecost" }
    : { ok: false, message: "Output directory .mergecost not found" };
}

export function checkDashboardBuild(): { ok: boolean; message: string } {
  return existsSync(join(process.cwd(), "dashboard", "dist", "index.html"))
    ? { ok: true, message: "Dashboard build available" }
    : { ok: false, message: "Dashboard build not found (run npm run dashboard:build)" };
}

export function checkGithubToken(): { ok: boolean; message: string } {
  return process.env.GITHUB_TOKEN
    ? { ok: true, message: "GITHUB_TOKEN found" }
    : { ok: false, message: "GITHUB_TOKEN not found" };
}
