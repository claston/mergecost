import type { AiSession } from "../domain/AiSession.js";

export type AgentLogSource = "claude-code" | "codex" | "generic-jsonl";

export interface ImportOptions {
  source: AgentLogSource;
  sourcePath?: string;
  since: Date;
  useGitContext: boolean;
  includeRaw: boolean;
}

export interface ImportResult {
  source: AgentLogSource;
  sourcePaths: string[];
  filesScanned: number;
  recordsScanned: number;
  sessionsImported: number;
  sessionsSkipped: number;
  sessions: AiSession[];
  warnings: string[];
  skippedReasons: Record<string, number>;
}

export interface AgentLogImporter {
  source: AgentLogSource;
  detectDefaultPaths(): Promise<string[]>;
  import(options: ImportOptions): Promise<ImportResult>;
}
