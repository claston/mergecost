import type { AiSession } from "../domain/AiSession.js";
import { AppError } from "../errors/AppError.js";

export function validateSessionsForScan(sessions: AiSession[]): AiSession[] {
  return sessions.map((session, index) => {
    if (!session.repoName) {
      throw new AppError(
        `Invalid AI session at index ${index}: repoName is required and could not be inferred from Git context.`,
      );
    }
    if (!session.branch) {
      throw new AppError(
        `Invalid AI session at index ${index}: branch is required and could not be inferred from Git context.`,
      );
    }
    return session;
  });
}
