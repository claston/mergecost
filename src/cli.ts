#!/usr/bin/env node
import { Command } from "commander";
import { registerScanCommand } from "./commands/scanCommand.js";
import { registerGitInfoCommand } from "./commands/gitInfoCommand.js";
import { registerPRCostCommand } from "./commands/prCostCommand.js";
import { registerImportCommand } from "./commands/importCommand.js";
import { registerDashboardCommand } from "./commands/dashboardCommand.js";
import { registerInitCommand } from "./commands/initCommand.js";
import { registerDoctorCommand } from "./commands/doctorCommand.js";
import { registerInitHooksCommand } from "./commands/initHooksCommand.js";
import { registerLedgerImportCodexCommand } from "./commands/ledgerImportCodexCommand.js";
import { registerLedgerReportCommand } from "./commands/ledgerReportCommand.js";
import { AppError } from "./errors/AppError.js";

const program = new Command();

program
  .name("mergecost")
  .description("Local-first AI usage ledger and cost analytics")
  .version("0.1.0");
registerScanCommand(program);
registerGitInfoCommand(program);
registerPRCostCommand(program);
registerImportCommand(program);
registerDashboardCommand(program);
registerInitCommand(program);
registerInitHooksCommand(program);
registerDoctorCommand(program);
registerLedgerImportCodexCommand(program);
registerLedgerReportCommand(program);

try {
  await program.parseAsync(process.argv);
} catch (error) {
  if (error instanceof AppError) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
