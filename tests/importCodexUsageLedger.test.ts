import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "vitest";
import { importCodexUsageLedger } from "../src/ledger/importCodexUsageLedger.js";

describe("importCodexUsageLedger", () => {
  test("imports rollout jsonl into usage ledger events", () => {
    const dir = mkdtempSync(join(tmpdir(), "mergecost-ledger-"));
    const sessionsDir = join(dir, "sessions");
    mkdirSync(sessionsDir);
    const rollout = join(sessionsDir, "rollout-001.jsonl");
    writeFileSync(
      rollout,
      [
        '{"type":"session_meta","payload":{"id":"sess1","timestamp":"2026-05-28T10:00:00Z","cwd":"C:/work/mergecost"}}',
        '{"type":"turn_context","payload":{"model":"gpt-5.3-codex"}}',
        '{"type":"event_msg","timestamp":"2026-05-28T10:10:00Z","payload":{"type":"token_count","info":{"total_token_usage":{"input_tokens":1000,"output_tokens":200,"cached_input_tokens":800,"reasoning_output_tokens":90}}}}',
      ].join("\n"),
      "utf8",
    );

    const result = importCodexUsageLedger({
      sourcePath: sessionsDir,
      developerId: "erica",
    });
    expect(result.filesScanned).toBe(1);
    expect(result.events).toHaveLength(1);
    expect(result.events[0].totalTokens).toBe(1200);
    expect(result.events[0].repoName).toBe("mergecost");
    expect(result.events[0].model).toBe("gpt-5.3-codex");
  });
});
