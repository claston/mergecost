import { describe, expect, test } from "vitest";
import { parseRepositorySlug } from "../src/github/parseRepositorySlug.js";

describe("parseRepositorySlug", () => {
  test("accepts owner/repo", () => {
    expect(parseRepositorySlug("owner/repo")).toEqual({ owner: "owner", repo: "repo" });
  });

  test("rejects invalid slug", () => {
    expect(() => parseRepositorySlug("owner")).toThrow("Invalid --repo value.");
  });
});
