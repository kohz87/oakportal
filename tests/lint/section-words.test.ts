import { describe, expect, it } from "vitest";
import { isAppSource } from "./is-app-source";
import { scanRule } from "./scan-rule";
import { sectionWords } from "./section-words";

// Files (or folders ending in "/") that may hold one of the words, each with the reason. A line that nothing needs any more fails, so take it off.
const ALLOWED: Record<string, string> = {
  "src/lib/templates/word-section/word-notice-html.ts": "What Oakcloud writes where a Word file's wording stands. It is recognised and never printed.",
  "src/server/mcp/tools/delete-record-proposal.ts": "Tells an agent which kind to send; the stored kind keeps its name.",
  "scripts/migration/fixture/": "Made-up client data for the import: clause 3 of a letter.",
  // Part P5 of the sections round rebuilds these on another branch. Take each line off when the two are joined.
  "src/app/(staff)/documents/_live/_lib/live-section-reason.ts": "P5",
  "src/app/(staff)/documents/generate/_components/SetupResolutionsCard.tsx": "P5",
  "src/components/resolutions/": "P5",
  "src/lib/live-doc/": "P5",
  "src/server/generation/missing-notice-problem.ts": "P5",
  "src/server/generation/resolutions/": "P5",
  "src/server/generation/sections/check-section-ticks.ts": "P5",
};

const run = (code: string, path = "src/x/Card.tsx") => sectionWords(path, code).map((hit) => hit.line);

describe("a person reads section, never partial or clause", () => {
  it("finds the words wherever a person reads them", () => {
    for (const code of [
      'const a = "Archived partial " + name;',
      "const a = `Restored version ${n} of partial ${name}`;",
      "const a = <p>\n  There are no standard clauses yet.</p>;",
      "const a = <b>partial</b>;",
      'const a = <SearchField placeholder="Search clauses" />;',
      'const a = { label: "Partials" };',
      'const KIND_LABEL: Record<string, string> = { partial: "partial" };',
      'const NOUNS = { partial: "A partial" } as const;',
      'const a = countNoun(n, "partial");',
      'const a = countNoun(n, isWord ? "clause" : "section");',
      'throw new ValidationError("Choose a resolution preset.");',
      'throw new ValidationError("A required section cannot be off.");',
    ]) expect(run(code), code).toHaveLength(1);
    expect(sectionWords("src/x/Card.tsx", "const a = <p>\n  A clause.</p>;")[0]).toMatchObject({ line: 2 });
  });
  it("reads Required as Always on only where sections are", () => {
    const code = 'const a = <TogglePill label="Required" />;';
    expect(run(code, "src/app/(staff)/documents/_live/Row.tsx")).toHaveLength(1);
    expect(run(code, "src/app/(staff)/documents/forms/Row.tsx")).toEqual([]);
  });
  it("leaves stored names, codes and plain words alone", () => {
    for (const code of [
      'import { archivePartial } from "@/server/templates/archive-partial";',
      'await requirePermission(ctx, "partials", "read");',
      'const a = row.kind === "partial" ? "section" : "template";',
      'await writeAudit(tx, ctx, { action: "PARTIAL_CREATED", resource: "partials", summary: "Created section " + name });',
      'type Kind = "partial" | "template";',
      'const a = <div className="clause" />;',
      'const a = "Saved preset " + name;',
      'const a = "Partially paid";',
    ]) expect(run(code), code).toEqual([]);
  });
  it("is clean on every file today, except those allowed", () => {
    const hits = scanRule(sectionWords, ["src", "scripts", "prisma"], isAppSource);
    const allowed = Object.keys(ALLOWED);
    expect(hits.filter((hit) => !allowed.some((path) => hit.startsWith(path)))).toEqual([]);
    expect(allowed.filter((path) => !hits.some((hit) => hit.startsWith(path))), "Nothing needs these lines any more: take them off ALLOWED").toEqual([]);
  });
});
