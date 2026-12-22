import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Every class the name check draws must have a rule in its stylesheet (a renamed class would silently lose its look).
const ROOT = join(__dirname, "..", "..");
const css = readFileSync(join(ROOT, "src", "styles", "forms-name-check.css"), "utf8");
const components = [
  "src/app/(public)/f/[publicId]/_components/PublicFormNameCheckControl.tsx",
  "src/app/(public)/f/[publicId]/_components/PublicFormNameCheckResult.tsx",
];

describe("forms-name-check.css", () => {
  it("has a rule for every class the name check uses", () => {
    const used = new Set<string>();
    for (const file of components) {
      const source = readFileSync(join(ROOT, file), "utf8");
      for (const match of source.matchAll(/className=(?:"|\{[`"])([^"`}]+)/g)) {
        for (const name of (match[1] ?? "").split(/\s+/)) {
          if (name.startsWith("pub-name-check")) used.add(name);
        }
      }
    }
    expect(used.size).toBeGreaterThan(5);
    for (const name of used) expect(css, name).toContain("." + name);
  });

  it("uses the app's colour tokens only, no literal colours", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
