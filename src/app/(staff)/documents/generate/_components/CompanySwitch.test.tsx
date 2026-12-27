import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { companyStanding } from "../_lib/company-standing";
import type { DocumentState } from "../_lib/document-state";
import { overviewText } from "../_lib/overview-text";
import { CompanySwitch } from "./CompanySwitch";

const [todo, fresh, done]: DocumentState[] = [{ kind: "todo", word: "3 to fill in", count: 3 }, { kind: "new", word: "Not opened yet", count: 0 }, { kind: "done", word: "Complete", count: 0 }];
const states = { a: [todo!, fresh!, done!], b: [done!, done!], c: [fresh!, fresh!], d: [todo!] };
const names = { a: "ZZ One", b: "ZZ Two", c: "ZZ Three", d: "ZZ Four" };
const companies = (["a", "b", "c", "d"] as const).map((id) => ({ id, name: names[id], ...companyStanding(states[id]) }));
const show = (all: typeof companies, companyId: string) => renderToStaticMarkup(<CompanySwitch companies={all} companyId={companyId} onCompany={() => undefined} />);

describe("the list of the batch's companies", () => {
  // Regression, 28 Dec 2026: it said "✓ Complete" of a company whose documents nobody had opened, and counted blanks where the line beside it counted documents.
  it("says how each stands with the words and numbers of the overview, and is green only when all its documents are complete", () => {
    expect(show(companies, "b")).toMatch(/doc-pick doc-pick-done"><select[^>]*aria-label="Company"/);
    expect(show(companies, "a")).toContain("doc-pick doc-pick-open");
    expect(show(companies, "c")).toContain('class="doc-pick"');
    for (const words of ["ZZ One · 1 to fill in, 1 not opened yet<", "ZZ Two · ✓ Complete<", "ZZ Three · 2 not opened yet<", "ZZ Four · 3 to fill in<"]) expect(show(companies, "b")).toContain(words);
    expect(overviewText(states.a)).toBe("3 documents: 1 to fill in, 1 not opened yet, 1 complete");
  });

  it("is not there for one company", () => {
    expect(show(companies.slice(0, 1), "a")).toBe("");
  });
});
