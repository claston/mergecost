import { AppError } from "../errors/AppError.js";
import type { AgentLogImporter, AgentLogSource } from "./AgentLogImporter.js";

export class ImporterRegistry {
  private readonly importers = new Map<AgentLogSource, AgentLogImporter>();

  register(importer: AgentLogImporter): void {
    this.importers.set(importer.source, importer);
  }

  get(source: AgentLogSource): AgentLogImporter {
    const importer = this.importers.get(source);
    if (!importer) {
      throw new AppError(
        `Unsupported import source: ${source}. Use claude-code, codex or generic-jsonl.`,
      );
    }
    return importer;
  }

  list(): AgentLogSource[] {
    return [...this.importers.keys()];
  }
}
