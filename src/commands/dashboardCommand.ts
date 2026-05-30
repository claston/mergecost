import { Command } from "commander";
import { serveDashboard } from "../dashboard/serveDashboard.js";
import { loadConfig } from "../config/loadConfig.js";

function parseBool(value: string): boolean {
  return value !== "false";
}

export function registerDashboardCommand(program: Command): void {
  program
    .command("dashboard")
    .description("Start local dashboard")
    .option("--port <port>", "Port")
    .option("--open <open>", "Open browser automatically")
    .action(async (options: { port?: string; open?: string }) => {
      const config = loadConfig();
      const port = Number(options.port ?? config.dashboard?.port ?? 4317);
      await serveDashboard(port);
      process.stdout.write("MergeCost Dashboard running locally\n\n");
      process.stdout.write(`URL: http://localhost:${port}\n`);
      process.stdout.write(
        "Privacy: reports are processed in your browser and are not uploaded.\n",
      );
      const shouldOpen = parseBool(String(options.open ?? config.dashboard?.open ?? true));
      if (shouldOpen) {
        process.stdout.write("Tip: open the URL above in your browser.\n");
      }
    });
}
