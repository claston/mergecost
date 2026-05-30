import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "vitest";
import { parseCsvSessions } from "../src/parsers/parseCsvSessions.js";

describe("parseCsvSessions", () => {
  test("parses valid csv", () => {
    const dir = mkdtempSync(join(tmpdir(), "mergecost-csv-"));
    const file = join(dir, "sessions.csv");
    writeFileSync(
      file,
      "id,provider,repoName,branch,startedAt,inputTokens\ns1,claude_code,repo,main,2026-05-20T10:00:00Z,1000\n",
    );

    const parsed = parseCsvSessions(file);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].inputTokens).toBe(1000);
  });
});
