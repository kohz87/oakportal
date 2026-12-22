import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PAGES } from "@/lib/nav/pages";

const SRC = resolve(__dirname, "../../..");
const STAFF = join(SRC, "app", "(staff)");

// Pages that another change will add `back=` to. Empty: every hidden page must carry a Back button.
export const ADDED_AT_MERGE: readonly string[] = [];

// Hidden pages that already return to their parent (the safe back address), so they are left alone.
export const ALREADY_HAS_BACK: readonly string[] = [
  "/preview/envelope/[id]",
  "/preview/form/[id]",
  "/preview/request/[id]",
];

// The Back button itself: a page heading given back=, or the link drawn directly on a page without that heading.
const BACK_PROP = /<PageHead\b[^<]*?\sback=["{]|<BackLink\s+fallback=/;
const IMPORT = /from\s+["']([^"']+)["']/g;

function resolveImport(spec: string, from: string): string | null {
  const base = spec.startsWith("@/app/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
  if (!base) return null;
  for (const ext of [".tsx", ".ts", "/index.tsx", "/index.ts"]) {
    const file = base + ext;
    if (existsSync(file)) return file;
  }
  return null;
}

// True when the page file, or a component it imports inside the staff pages, passes back=.
function hasBack(file: string, seen = new Set<string>()): boolean {
  if (seen.has(file)) return false;
  seen.add(file);
  const source = readFileSync(file, "utf8");
  if (BACK_PROP.test(source)) return true;
  for (const match of source.matchAll(IMPORT)) {
    const next = resolveImport(match[1] ?? "", file);
    if (!next || !next.startsWith(STAFF) || next.endsWith(".test.tsx") || next.endsWith(".test.ts")) continue;
    if (next.endsWith("/page.tsx") && next !== file) continue;
    if (hasBack(next, seen)) return true;
  }
  return false;
}

// A link or button of the page's own saying "Back to …": a second Back beside the shared one.
const SECOND_BACK = /(>\s*|["'])Back to /;

// The page file and every component it imports inside the staff pages.
function pageSources(file: string, seen = new Set<string>()): string[] {
  if (seen.has(file)) return [];
  seen.add(file);
  const source = readFileSync(file, "utf8");
  const found = [file];
  for (const match of source.matchAll(IMPORT)) {
    const next = resolveImport(match[1] ?? "", file);
    if (!next || !next.startsWith(STAFF) || next.endsWith("/page.tsx")) continue;
    found.push(...pageSources(next, seen));
  }
  return found;
}

const pageFile = (path: string) => join(STAFF, path.slice(1), "page.tsx");
const hidden = PAGES.filter((p) => p.hidden === true);

describe("Back on every hidden page", () => {
  it("names only hidden pages in the merge and exception lists, and each has a page file", () => {
    for (const path of [...ADDED_AT_MERGE, ...ALREADY_HAS_BACK]) {
      expect(hidden.map((p) => p.path), path).toContain(path);
      expect(existsSync(pageFile(path)), path).toBe(true);
    }
  });

  it("gives every other hidden page a Back button", () => {
    const skip = new Set([...ADDED_AT_MERGE, ...ALREADY_HAS_BACK]);
    const missing = hidden.map((p) => p.path).filter((path) => !skip.has(path) && !hasBack(pageFile(path)));
    expect(missing).toEqual([]);
  });

  it("gives no hidden page a second Back of its own, nor the not-found page", () => {
    const files = [...hidden.flatMap((p) => pageSources(pageFile(p.path))), join(STAFF, "not-found.tsx")];
    const second = [...new Set(files)].filter((file) => SECOND_BACK.test(readFileSync(file, "utf8"))).map((file) => file.slice(SRC.length + 1));
    expect(second).toEqual([]);
  });
});
