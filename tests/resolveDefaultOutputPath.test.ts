import { existsSync, rmSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { resolveDefaultOutputPath } from "../src/output/resolveDefaultOutputPath.js";

describe("resolveDefaultOutputPath", () => {
  test("returns default import path", () => {
    const path = resolveDefaultOutputPath({ command: "import", format: "json" });
    expect(path).toBe(".mergecost/sessions.json");
  });

  test("returns undefined for scan text", () => {
    const path = resolveDefaultOutputPath({ command: "scan", format: "text" });
    expect(path).toBeUndefined();
  });

  test("creates directory when resolving", () => {
    rmSync(".mergecost", { recursive: true, force: true });
    resolveDefaultOutputPath({ command: "pr-cost", format: "json" });
    expect(existsSync(".mergecost")).toBe(true);
  });
});
