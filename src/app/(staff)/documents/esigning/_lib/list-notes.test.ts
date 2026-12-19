import { describe, expect, it } from "vitest";
import { listNotes } from "./list-notes";

describe("listNotes", () => {
  it("has no note when nothing is searched", () => {
    expect(listNotes({ tab: "all", q: "" })).toEqual([]);
  });

  it("says the tab counts follow the search text", () => {
    expect(listNotes({ tab: "all", q: "lantern" })).toEqual(["Tab counts are filtered: they show only envelopes matching “lantern”."]);
  });

  it("says the tab counts follow the company text", () => {
    expect(listNotes({ tab: "all", q: "", company: "ZZ UX TEST" })).toEqual([
      "Tab counts are filtered: they show only envelopes for company names matching “ZZ UX TEST”.",
    ]);
  });

  it("says both, in one note each, for a search and a company text", () => {
    expect(listNotes({ tab: "all", q: "a", company: "b" })).toEqual([
      "Tab counts are filtered: they show only envelopes matching “a” and company names matching “b”.",
    ]);
  });

  it("adds the Needs attention note after the filter notes, unchanged", () => {
    expect(listNotes({ tab: "attn", q: "a", company: "b" })).toEqual([
      "Tab counts are filtered: they show only envelopes matching “a” and company names matching “b”.",
      "Needs attention lists envelopes a signer declined. Drafts are under Drafts; expired ones are under Voided or expired.",
    ]);
  });
});
