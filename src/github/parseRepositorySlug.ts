import { AppError } from "../errors/AppError.js";

export function parseRepositorySlug(value: string): { owner: string; repo: string } {
  const trimmed = value.trim();
  const parts = trimmed.split("/");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new AppError(
      "Invalid --repo value. Use owner/repo, for example clastonconta1/ofx-engine.",
    );
  }
  return { owner: parts[0], repo: parts[1] };
}
