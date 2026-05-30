import { describe, expect, test } from "vitest";
import { sanitizeRawRecord } from "../src/importers/sanitizeRawRecord.js";

describe("sanitizeRawRecord", () => {
  test("removes sensitive fields but keeps usage tokens", () => {
    const result = sanitizeRawRecord({
      prompt: "secret",
      response: "secret",
      usage: { input_tokens: 10, output_tokens: 5 },
    }) as Record<string, unknown>;
    expect(result.prompt).toBeUndefined();
    expect(result.response).toBeUndefined();
    expect(result.usage).toBeDefined();
  });
});
