import { describe, expect, it } from "vitest";
import { findPrefill } from "./find-prefill";

const pickers = {
  sharePointOn: false,
  senderMailed: true,
  linkedFolders: {}, canSaveContact: false, canLinkOfficer: false, canLinkFolder: false, canUpdateContact: false, canReadContacts: false, canPinSigners: false, alwaysCc: [], canSetAlwaysCc: false,
  companies: [{ id: "k1", name: "Kopi Lane Holdings" }],
  vault: [{ id: "v1", name: "Consent letter.pdf", companyId: "k1", companyName: "Kopi Lane Holdings", detail: "Contract", blockedReason: null }],
  generated: [{ id: "g1", name: "Resolution", companyId: null, companyName: null, detail: "Final", blockedReason: null }, { id: "g2", name: "Draft resolution", companyId: null, companyName: null, detail: "Draft", blockedReason: "Finalise this document before sending it for signing." }],
};

describe("findPrefill", () => {
  it("finds a vault document from ?doc=", () => {
    expect(findPrefill(pickers, "v1", undefined)?.source).toBe("VAULT");
  });

  it("finds a generated document from ?generated=", () => {
    expect(findPrefill(pickers, undefined, "g1")?.source).toBe("GENERATED");
  });

  it("does not start an envelope from a generated document that is not finalised", () => {
    expect(findPrefill(pickers, undefined, "g2")).toBeNull();
  });

  it("is null for an unknown id or no id", () => {
    expect(findPrefill(pickers, "nope", undefined)).toBeNull();
    expect(findPrefill(pickers, undefined, undefined)).toBeNull();
  });
});
