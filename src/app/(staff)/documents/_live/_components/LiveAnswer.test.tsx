import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { DeskAsks } from "../_lib/desk-types";
import { LiveAnswer } from "./LiveAnswer";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("LiveAnswer", () => {
  const spec = { key: "agreement.effectiveDate", label: "Effective date", type: "date" as const, choices: [], source: "inferred" as const };
  const html = (field: object, asks: Partial<DeskAsks> = {}) =>
    renderToStaticMarkup(<LiveAnswer asks={asks as DeskAsks} state={{ fields: { [spec.key]: { value: "", source: "agreement", sourceNote: "on signing", ...field } } } as unknown as LiveState} spec={spec} question={null} name="n" onChange={vi.fn()} />);

  // GH15: the document printed the agreement's own date, and nobody was asked.
  it("says what the agreement says about its effective date while nobody answered", () => {
    expect(html({})).toContain("The agreement says: on signing");
    expect(html({ value: "1 Dec 2026", sourceNote: null })).not.toContain("The agreement says");
    expect(html({ value: "the date of signing", source: "person", sourceNote: null })).not.toContain("The agreement says");
    // Still so once somebody chose the words and went back to a date.
    expect(html({ source: "person" })).toContain("The agreement says: on signing");
  });

  it("says that the agreement's day goes in for a blank, and for the words only while the agreement itself names one", () => {
    const has = { dateInstead: { text: "The agreement has 5 Jan 2027", forWords: true } };
    const words = { value: "the date of signing", source: "person" };
    for (const field of [{ source: "person", sourceNote: null }, words]) expect(html(field, has)).toContain("The agreement has 5 Jan 2027. Save puts that in.");
    expect(html(words, { dateInstead: { text: "The agreement was activated on 10 Dec 2026", forWords: false } })).not.toContain("Save puts that in");
    expect(html({ value: "6 Jan 2027", source: "person" }, has)).not.toContain("Save puts that in");
  });

  // S4: the date stood in the letter alone, and nothing said so.
  it("says that a typed date stands in this document alone, with a press only for who may edit the agreement", () => {
    const typed = { value: "5 Jan 2027", source: "person" };
    const give = async () => null;
    expect(html(typed, { agreementDate: { given: null, give } })).toMatch(/Only in this document\. <button type="button" class="live-link">Put it into the agreement too<\/button>/);
    const without = html(typed, { agreementDate: { given: null, give: null } });
    expect(without).toContain("Only in this document.");
    expect(without).not.toContain("Put it into the agreement");
    expect(html(typed, { agreementDate: { given: { day: "2027-01-05", unlocked: null }, give } })).toContain("The agreement has this date too.");
    for (const [field, asks] of [[typed, {}], [typed, { agreementDate: null }], [{ value: "the date of signing", source: "person" }, { agreementDate: { given: null, give } }], [{ value: "10 Dec 2026" }, { agreementDate: { given: null, give } }]] as const) expect(html(field, asks)).not.toContain("Only in this document");
  });
});
