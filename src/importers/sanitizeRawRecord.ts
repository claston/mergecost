const BLOCKED_PATTERNS = [
  "prompt",
  "content",
  "message",
  "messages",
  "response",
  "completion",
  "text",
  "diff",
  "patch",
  "code",
  "file",
  "secret",
  "api_key",
  "apikey",
  "password",
  "authorization",
];

const USAGE_ALLOWLIST = new Set([
  "input_tokens",
  "output_tokens",
  "cache_tokens",
  "total_tokens",
  "reasoning_tokens",
]);

function isBlockedKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (USAGE_ALLOWLIST.has(lower)) return false;
  if (lower === "token") return true;
  return BLOCKED_PATTERNS.some((pattern) => lower.includes(pattern));
}

export function sanitizeRawRecord(record: unknown): unknown {
  if (Array.isArray(record)) {
    return record.map((item) => sanitizeRawRecord(item));
  }
  if (!record || typeof record !== "object") return record;

  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record as Record<string, unknown>)) {
    if (isBlockedKey(key)) continue;
    clean[key] = sanitizeRawRecord(value);
  }
  return clean;
}
