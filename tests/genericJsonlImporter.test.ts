import { describe, expect, test } from "vitest";
import { GenericJsonlImporter } from "../src/importers/GenericJsonlImporter.js";

describe("GenericJsonlImporter", () => {
  test("imports normalized fixture", async () => {
    const importer = new GenericJsonlImporter("unknown");
    const result = await importer.import({
      source: "generic-jsonl",
      sourcePath: "./fixtures/generic-jsonl/normalized.jsonl",
      since: new Date("2026-05-01T00:00:00Z"),
      useGitContext: false,
      includeRaw: false,
    });
    expect(result.sessionsImported).toBe(2);
    expect(result.sessions[0].id).toBeDefined();
  });
});
