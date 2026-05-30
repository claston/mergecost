import { Command } from "commander";
import {
  checkConfigFile,
  checkDashboardBuild,
  checkGitAvailable,
  checkGitRepository,
  checkGithubToken,
  checkNodeVersion,
  checkOutputDirectory,
} from "../system/checks.js";

export function registerDoctorCommand(program: Command): void {
  program
    .command("doctor")
    .description("Check local MergeCost setup")
    .action(() => {
      const checks = [
        checkNodeVersion(),
        checkGitAvailable(),
        checkGitRepository(),
        checkConfigFile(),
        checkOutputDirectory(),
        checkDashboardBuild(),
        checkGithubToken(),
      ];
      process.stdout.write("MergeCost Doctor\n\n");
      for (const check of checks) {
        process.stdout.write(`${check.ok ? "✓" : "!"} ${check.message}\n`);
      }
    });
}
