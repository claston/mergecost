import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "vitest";
import { readGitEvents } from "../src/git-events/readGitEvents.js";

describe("readGitEvents", () => {
  test("returns only valid jsonl git events", () => {
    const dir = mkdtempSync(join(tmpdir(), "mergecost-events-"));
    const filePath = join(dir, "git-events.jsonl");
    writeFileSync(
      filePath,
      [
        '{"type":"commit","timestamp":"2026-05-20T10:00:00Z","branch":"feat/x","commitSha":"abc"}',
        '{"type":"unknown","timestamp":"2026-05-20T10:00:00Z"}',
        "invalid-json",
      ].join("\n"),
      "utf8",
    );

    const events = readGitEvents(filePath);
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe("commit");
  });
});
