import { spawn } from "node:child_process";
import type { CommandResult, GitCommandRunner } from "./GitCommandRunner.js";

export class ChildProcessGitCommandRunner implements GitCommandRunner {
  async run(args: string[], cwd?: string): Promise<CommandResult> {
    return new Promise((resolve) => {
      try {
        const child = spawn("git", args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
        let stdout = "";
        let stderr = "";
        child.stdout.on("data", (d) => (stdout += String(d)));
        child.stderr.on("data", (d) => (stderr += String(d)));
        child.on("close", (code) => {
          resolve({ stdout: stdout.trim(), stderr: stderr.trim(), exitCode: code ?? 1 });
        });
        child.on("error", () => {
          resolve({ stdout: "", stderr: "Git command failed", exitCode: 1 });
        });
      } catch {
        resolve({ stdout: "", stderr: "Git command not found", exitCode: 1 });
      }
    });
  }
}
