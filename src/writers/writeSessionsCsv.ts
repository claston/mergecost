import { writeFileSync } from "node:fs";
import { stringify } from "csv-stringify/sync";
import type { AiSession } from "../domain/AiSession.js";

export function writeSessionsCsv(outputPath: string, sessions: AiSession[]): void {
  const content = stringify(sessions, {
    header: true,
    columns: [
      "id",
      "provider",
      "model",
      "repoPath",
      "repoName",
      "branch",
      "startedAt",
      "endedAt",
      "inputTokens",
      "outputTokens",
      "cacheTokens",
      "reasoningTokens",
      "totalTokens",
      "estimatedCostUsd",
    ],
  });
  writeFileSync(outputPath, content, "utf8");
}
