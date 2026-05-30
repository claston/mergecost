import { createHash } from "node:crypto";

export function hashSessionId(parts: string[]): string {
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 16);
}
