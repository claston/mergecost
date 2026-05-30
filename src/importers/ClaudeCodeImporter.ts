import { homedir } from "node:os";
import type { AgentLogImporter, ImportOptions, ImportResult } from "./AgentLogImporter.js";
import { importFromPaths } from "./importFromPaths.js";

export class ClaudeCodeImporter implements AgentLogImporter {
  source = "claude-code" as const;

  async detectDefaultPaths(): Promise<string[]> {
    const home = homedir();
    return [
      `${home}/.claude/projects`,
      `${home}/.config/claude`,
      `${home}/Library/Application Support/Claude`,
    ];
  }

  async import(options: ImportOptions): Promise<ImportResult> {
    const sourcePaths = options.sourcePath ? [options.sourcePath] : await this.detectDefaultPaths();
    const imported = importFromPaths({
      source: this.source,
      provider: "claude_code",
      sourcePaths,
      since: options.since,
    });
    const skipped = Object.values(imported.skippedReasons).reduce((a, b) => a + b, 0);
    return {
      source: this.source,
      sourcePaths,
      filesScanned: imported.filesScanned,
      recordsScanned: imported.recordsScanned,
      sessionsImported: imported.sessions.length,
      sessionsSkipped: skipped,
      sessions: imported.sessions,
      warnings: imported.warnings,
      skippedReasons: imported.skippedReasons,
    };
  }
}
