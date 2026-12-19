import { describe, expect, it } from "vitest";
import { buildEnvelopeListHref } from "./envelope-list-href";
import type { EnvelopeListParams } from "./read-envelope-list-params";

const base: EnvelopeListParams = { tab: "all", q: "", company: "", view: "table", page: 1 };

describe("buildEnvelopeListHref with the Company search", () => {
  it("is the plain list for the defaults", () => {
    expect(buildEnvelopeListHref(base)).toBe("/documents/esigning");
  });

  it("puts the company text in the link, encoded like the search text", () => {
    expect(buildEnvelopeListHref({ ...base, company: "ZZ UX TEST" })).toBe("/documents/esigning?company=ZZ+UX+TEST");
  });

  it("keeps the tab, search, view, sort and page that were already set", () => {
    const href = buildEnvelopeListHref(
      { tab: "draft", q: "one", view: "cards", page: 3, sort: { key: "title", dir: "desc" }, company: "ZZ UX TEST" },
      { page: 3 },
    );
    const params = new URL(href, "https://example.test").searchParams;
    expect(params.get("tab")).toBe("draft");
    expect(params.get("q")).toBe("one");
    expect(params.get("view")).toBe("cards");
    expect(params.get("sort")).toBe("title");
    expect(params.get("dir")).toBe("desc");
    expect(params.get("company")).toBe("ZZ UX TEST");
    expect(params.get("page")).toBe("3");
  });

  it("starts at page 1 when the company changes", () => {
    const href = buildEnvelopeListHref({ ...base, page: 3 }, { company: "ZZ UX TEST" });
    expect(href).not.toContain("page=");
    expect(href).toContain("company=ZZ+UX+TEST");
  });

  it("keeps the page when only the sort changes", () => {
    const href = buildEnvelopeListHref({ ...base, page: 3 }, { sort: { key: "title", dir: "asc" } });
    expect(new URL(href, "https://example.test").searchParams.get("page")).toBe("3");
  });

  it("leaves an empty company out of the link", () => {
    expect(buildEnvelopeListHref({ ...base, company: "" })).toBe("/documents/esigning");
  });

  it("carries the search and the company together", () => {
    const params = new URL(buildEnvelopeListHref({ ...base, q: "lantern", company: "ZZ UX TEST" }), "https://example.test").searchParams;
    expect(params.get("q")).toBe("lantern");
    expect(params.get("company")).toBe("ZZ UX TEST");
  });
});
