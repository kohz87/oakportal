import { describe, expect, it } from "vitest";
import { buildEnvelopeListHref } from "./envelope-list-href";
import { readEnvelopeListParams } from "./read-envelope-list-params";

describe("readEnvelopeListParams", () => {
  it("falls back to the defaults for unknown values", () => {
    expect(readEnvelopeListParams({ tab: "SENT", view: "grid", page: "-4" })).toEqual({ tab: "all", q: "", company: "", view: "table", page: 1 });
  });

  it("reads a valid tab, view, search and page", () => {
    expect(readEnvelopeListParams({ tab: "wait", view: "cards", q: "  Tan ", page: "3" })).toEqual({
      tab: "wait",
      q: "Tan",
      company: "",
      view: "cards",
      page: 3,
    });
  });
});

describe("the list sort", () => {
  it("reads a sortable column and its direction, and ignores any other", () => {
    expect(readEnvelopeListParams({ sort: "title", dir: "desc" }).sort).toEqual({ key: "title", dir: "desc" });
    expect(readEnvelopeListParams({ sort: "stageAt" }).sort).toEqual({ key: "stageAt", dir: "asc" });
    expect(readEnvelopeListParams({ sort: "lastActivity", dir: "desc" }).sort).toEqual({ key: "lastActivity", dir: "desc" });
    expect(readEnvelopeListParams({ sort: "signedCount" }).sort).toBeUndefined();
  });

  it("keeps the sort in the link, in both directions", () => {
    const base = { tab: "all" as const, q: "", company: "", view: "table" as const, page: 1 };
    expect(buildEnvelopeListHref({ ...base, sort: { key: "title", dir: "asc" } })).toBe("/documents/esigning?sort=title");
    expect(buildEnvelopeListHref({ ...base, sort: { key: "createdAt", dir: "desc" } }, { tab: "wait" })).toBe("/documents/esigning?tab=wait&sort=createdAt&dir=desc");
  });
});

describe("the Sent/Completed sort and the Drafts tab", () => {
  it("keeps the sort on every tab, since the column is on every tab", () => {
    const done = readEnvelopeListParams({ tab: "done", sort: "stageAt", dir: "desc" });
    expect(done.sort).toEqual({ key: "stageAt", dir: "desc" });
    expect(readEnvelopeListParams({ tab: "wait", sort: "stageAt" }).sort).toEqual({ key: "stageAt", dir: "asc" });
    expect(buildEnvelopeListHref(done, { tab: "wait" })).toBe("/documents/esigning?tab=wait&sort=stageAt&dir=desc");
  });

  it("reads the Drafts tab", () => {
    expect(readEnvelopeListParams({ tab: "draft" }).tab).toBe("draft");
  });
});

describe("buildEnvelopeListHref", () => {
  const base = { tab: "all" as const, q: "", company: "", view: "table" as const, page: 1 };

  it("leaves defaults out of the link", () => {
    expect(buildEnvelopeListHref(base)).toBe("/documents/esigning");
  });

  it("keeps the other filters and goes back to page 1 when the tab changes", () => {
    const href = buildEnvelopeListHref({ ...base, q: "Consent", view: "cards", page: 4 }, { tab: "done" });
    expect(href).toBe("/documents/esigning?tab=done&q=Consent&view=cards");
  });
});

describe("the Company search", () => {
  it("reads the company text, trimmed and cut at 200 characters, and defaults to none", () => {
    expect(readEnvelopeListParams({}).company).toBe("");
    expect(readEnvelopeListParams({ company: "  ZZ UX TEST Alpha  " }).company).toBe("ZZ UX TEST Alpha");
    expect(readEnvelopeListParams({ company: "x".repeat(300) }).company).toHaveLength(200);
  });

  it("goes back to page 1 and keeps the other filters when the company changes", () => {
    const params = readEnvelopeListParams({ tab: "wait", q: "one", page: "3" });
    expect(buildEnvelopeListHref(params, { company: "ZZ UX TEST" })).toBe("/documents/esigning?tab=wait&q=one&company=ZZ+UX+TEST");
  });
});
