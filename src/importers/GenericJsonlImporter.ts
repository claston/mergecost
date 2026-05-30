import type { AiProvider } from "../domain/AiSession.js";
import type { AgentLogImporter, ImportOptions, ImportResult } from "./AgentLogImporter.js";
import { importFromPaths } from "./importFromPaths.js";

function defaultPaths(): string[] {
  return ["./logs", "."];
}

export class GenericJsonlImporter implements AgentLogImporter {
  source = "generic-jsonl" as const;
  constructor(private readonly provider: AiProvider = "unknown") {}

  async detectDefaultPaths(): Promise<string[]> {
    return defaultPaths();
  }

  async import(options: ImportOptions): Promise<ImportResult> {
    const sourcePaths = options.sourcePath ? [options.sourcePath] : await this.detectDefaultPaths();
    const imported = importFromPaths({
      source: this.source,
      provider: this.provider,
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
