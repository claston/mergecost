import type { AgentLogSource } from "../importers/AgentLogImporter.js";

export interface ImportReport {
  generatedAt: string;
  source: AgentLogSource;
  sourcePaths: string[];
  filesScanned: number;
  recordsScanned: number;
  sessionsImported: number;
  sessionsSkipped: number;
  outputPath?: string;
  dryRun: boolean;
  warnings: string[];
  skippedReasons: Record<string, number>;
}
