import { describe, expect, test } from "vitest";
import { parseSinceToDate } from "../src/utils/parseSince.js";

describe("parseSinceToDate", () => {
  test("parses 7d", () => {
    const now = new Date("2026-05-28T00:00:00.000Z");
    const result = parseSinceToDate("7d", now);
    expect(result.toISOString()).toBe("2026-05-21T00:00:00.000Z");
  });

  test("parses 14d", () => {
    const now = new Date("2026-05-28T00:00:00.000Z");
    const result = parseSinceToDate("14d", now);
    expect(result.toISOString()).toBe("2026-05-14T00:00:00.000Z");
  });

  test("throws on invalid value", () => {
    expect(() => parseSinceToDate("2w")).toThrow("Invalid --since value.");
  });
});
