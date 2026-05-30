import { describe, expect, test } from "vitest";
import { normalizeUsageRecord } from "../src/importers/normalizeUsageRecord.js";

describe("normalizeUsageRecord", () => {
  test("normalizes usage tokens and computes totals", () => {
    const result = normalizeUsageRecord(
      {
        session_id: "abc",
        tool: "codex",
        timestamp: "2026-05-20T10:00:00Z",
        usage: { input_tokens: 1000, output_tokens: 500, reasoning_tokens: 100 },
      },
      "x.jsonl",
      "unknown",
    );
    expect(result.session?.provider).toBe("codex");
    expect(result.session?.totalTokens).toBe(1600);
  });
});
