import { describe, expect, it } from "vitest";
import { buildEnvelopeListHref } from "./envelope-list-href";
import { readEnvelopeListParams } from "./read-envelope-list-params";

describe("readEnvelopeListParams", () => {
  it("falls back to the defaults for unknown values", () => {
    expect(readEnvelopeListParams({ tab: "SENT", view: "grid", page: "-4" })).toEqual({ tab: "all", q: "", view: "table", page: 1 });
  });

  it("reads a valid tab, view, search and page", () => {
    expect(readEnvelopeListParams({ tab: "wait", view: "cards", q: "  Tan ", page: "3" })).toEqual({
      tab: "wait",
      q: "Tan",
      view: "cards",
      page: 3,
    });
  });
});

describe("buildEnvelopeListHref", () => {
  const base = { tab: "all" as const, q: "", view: "table" as const, page: 1 };

  it("leaves defaults out of the link", () => {
    expect(buildEnvelopeListHref(base)).toBe("/documents/esigning");
  });

  it("keeps the other filters and goes back to page 1 when the tab changes", () => {
    const href = buildEnvelopeListHref({ ...base, q: "Consent", view: "cards", page: 4 }, { tab: "done" });
    expect(href).toBe("/documents/esigning?tab=done&q=Consent&view=cards");
  });
});
