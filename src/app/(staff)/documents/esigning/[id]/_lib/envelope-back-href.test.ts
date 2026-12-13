import { describe, expect, it } from "vitest";
import { envelopeBackHref } from "./envelope-back-href";

const ID = "env1";

describe("envelopeBackHref", () => {
  it("goes to the list with its tab, search, sort and page kept, and this row in view", () => {
    const href = envelopeBackHref("/documents/esigning?tab=wait&q=lease&page=2", ID);
    expect(href.startsWith("/documents/esigning?")).toBe(true);
    expect(href).toContain("tab=wait");
    expect(href).toContain("q=lease");
    expect(href).toContain("page=2");
    expect(href.endsWith("#row-" + ID)).toBe(true);
  });

  it("keeps a company page it was opened from", () => {
    expect(envelopeBackHref("/companies/c1?tab=signing", ID)).toBe("/companies/c1?tab=signing");
  });

  it("refuses other sites, protocol-relative addresses and this envelope or the wizard", () => {
    for (const raw of ["https://evil.example", "//evil", "/documents/esigning/" + ID, "/documents/esigning/new?envelope=x"]) {
      expect(envelopeBackHref(raw, ID)).toBe("/documents/esigning#row-" + ID);
    }
  });

  it("goes to the list when nothing is given", () => {
    expect(envelopeBackHref(undefined, ID)).toBe("/documents/esigning");
  });

  it("is the same when an address it gave comes back, as after a failed download or a preview", () => {
    for (const from of ["/documents/esigning?tab=void&page=2", "/companies/c1?tab=signing"]) {
      const once = envelopeBackHref(from, "e1");
      expect(envelopeBackHref(once, "e1")).toBe(once);
    }
  });
});
