import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "vitest";
import { findConfigFile, loadConfig } from "../src/config/loadConfig.js";

describe("loadConfig", () => {
  test("finds and loads .mergecostrc", () => {
    const root = mkdtempSync(join(tmpdir(), "mergecost-config-"));
    const file = join(root, ".mergecostrc");
    writeFileSync(file, JSON.stringify({ defaultSince: "14d" }), "utf8");
    expect(findConfigFile(root)).toBe(file);
    expect(loadConfig(root).defaultSince).toBe("14d");
  });
});
