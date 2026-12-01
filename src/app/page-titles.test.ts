import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const APP = join(__dirname);

function pages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return pages(full);
    return entry.name === "page.tsx" ? [full] : [];
  });
}

// Every page names itself in the browser tab as "<Page> · Oakportal" (a page about one record builds its title from the record's name).
describe("browser tab titles", () => {
  it("gives every page a title ending in · Oakportal", () => {
    const missing: string[] = [];
    for (const file of pages(APP)) {
      const source = readFileSync(file, "utf8");
      const fixed = source.match(/export const metadata[^=]*=\s*\{\s*title:\s*"([^"]+)"/);
      if (fixed) {
        if (!/ · Oakportal$/.test(fixed[1] ?? "")) missing.push(file + " (title does not end with · Oakportal)");
      } else if (!source.includes("export const generateMetadata")) {
        missing.push(file);
      }
    }
    expect(missing).toEqual([]);
  });
});
