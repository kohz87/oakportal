import { describe, expect, it } from "vitest";
import { findPrefill } from "./find-prefill";

const pickers = {
  companies: [{ id: "k1", name: "Kopi Lane Holdings" }],
  vault: [{ id: "v1", name: "Consent letter.pdf", companyId: "k1", companyName: "Kopi Lane Holdings", detail: "Contract" }],
  generated: [{ id: "g1", name: "Resolution", companyId: null, companyName: null, detail: "Final" }],
};

describe("findPrefill", () => {
  it("finds a vault document from ?doc=", () => {
    expect(findPrefill(pickers, "v1", undefined)?.source).toBe("VAULT");
  });

  it("finds a generated document from ?generated=", () => {
    expect(findPrefill(pickers, undefined, "g1")?.source).toBe("GENERATED");
  });

  it("is null for an unknown id or no id", () => {
    expect(findPrefill(pickers, "nope", undefined)).toBeNull();
    expect(findPrefill(pickers, undefined, undefined)).toBeNull();
  });
});
