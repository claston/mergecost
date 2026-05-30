import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "vitest";
import { parseJsonSessions } from "../src/parsers/parseJsonSessions.js";

describe("parseJsonSessions", () => {
  test("parses valid json", () => {
    const dir = mkdtempSync(join(tmpdir(), "mergecost-json-"));
    const file = join(dir, "sessions.json");
    writeFileSync(
      file,
      JSON.stringify([
        {
          id: "s1",
          provider: "claude_code",
          repoName: "repo",
          branch: "main",
          startedAt: "2026-05-20T10:00:00Z",
        },
      ]),
    );
    const parsed = parseJsonSessions(file);
    expect(parsed).toHaveLength(1);
  });

  test("rejects invalid json", () => {
    const dir = mkdtempSync(join(tmpdir(), "mergecost-json-"));
    const file = join(dir, "sessions.json");
    writeFileSync(file, "{");
    expect(() => parseJsonSessions(file)).toThrow("Invalid JSON input file.");
  });
});
