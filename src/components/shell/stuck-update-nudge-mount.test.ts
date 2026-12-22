import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "../..");
const STAFF_LAYOUT = "app/(staff)/layout.tsx";

// Public pages (forms, signing) are drawn by the root and (public) layouts, so neither may bring the nudge in, even indirectly.
describe("where StuckUpdateNudge is mounted", () => {
  it("is imported by the staff layout and nothing else, so no public page runs it", () => {
    const importers = readdirSync(SRC, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && !file.startsWith("generated"))
      .filter((file) => /(from|import\()\s*["'][^"']*\/StuckUpdateNudge["']/.test(readFileSync(join(SRC, file), "utf8")))
      .map((file) => relative(SRC, join(SRC, file)).split(sep).join("/"));
    expect(importers).toEqual([STAFF_LAYOUT]);
  });

  it("sits beside the page as a leaf, never around it", () => {
    expect(readFileSync(join(SRC, STAFF_LAYOUT), "utf8")).toContain("<StuckUpdateNudge />");
  });
});
