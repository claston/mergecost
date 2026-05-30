import type { AiSession } from "../domain/AiSession.js";

export function filterSessionsSince(sessions: AiSession[], sinceDate: Date): AiSession[] {
  return sessions.filter((session) => new Date(session.startedAt) >= sinceDate);
}
