import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("the template page", () => {
  // A second way back opened the bare list, without the search and page number that the shared Back keeps.
  it("has the shared Back only", () => {
    const source = readFileSync(path.join(__dirname, "page.tsx"), "utf8");
    expect(source).toContain('back="/setup/templates"');
    expect(source).not.toContain("Back to templates");
  });
});
