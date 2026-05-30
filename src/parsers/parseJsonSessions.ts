import { readFileSync } from "node:fs";
import { AppError } from "../errors/AppError.js";
import type { AiSession } from "../domain/AiSession.js";
import { aiSessionSchema } from "./sessionSchema.js";

export function parseJsonSessions(inputPath: string): AiSession[] {
  let parsed: unknown;
  try {
    const content = readFileSync(inputPath, "utf8");
    parsed = JSON.parse(content);
  } catch {
    throw new AppError("Invalid JSON input file.");
  }

  if (!Array.isArray(parsed)) {
    throw new AppError("Invalid JSON input file.");
  }

  return parsed.map((item, index) => {
    const result = aiSessionSchema.safeParse(item);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new AppError(
        `Invalid AI session at index ${index}: ${issue.path.join(".")} is required.`,
      );
    }
    return result.data;
  });
}
