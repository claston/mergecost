import { AppError } from "../errors/AppError.js";

const SINCE_REGEX = /^(\d+)d$/;
const ALLOWED_DAYS = new Set([1, 7, 14, 30, 90]);

export function parseSinceToDate(since: string, now = new Date()): Date {
  const match = SINCE_REGEX.exec(since);
  if (!match) {
    throw new AppError("Invalid --since value. Use values like 7d, 14d, 30d or 90d.");
  }

  const days = Number(match[1]);
  if (!ALLOWED_DAYS.has(days)) {
    throw new AppError("Invalid --since value. Use values like 1d, 7d, 14d, 30d or 90d.");
  }

  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}
