import { writeFileSync } from "node:fs";
import type { AiSession } from "../domain/AiSession.js";

export function writeSessionsJson(outputPath: string, sessions: AiSession[]): void {
  writeFileSync(outputPath, JSON.stringify(sessions, null, 2), "utf8");
}
