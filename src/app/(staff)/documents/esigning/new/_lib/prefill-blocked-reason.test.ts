import { describe, expect, it } from "vitest";
import { prefillBlockedReason } from "./prefill-blocked-reason";

const reason = "Finalise this document before sending it for signing.";
const pickers = {
  sharePointOn: false,
  senderMailed: true,
  linkedFolders: {}, canSaveContact: false, canLinkOfficer: false, canLinkFolder: false, canUpdateContact: false, canReadContacts: false, canPinSigners: false, alwaysCc: [], canSetAlwaysCc: false,
  companies: [],
  vault: [],
  generated: [
    { id: "g1", name: "Resolution", companyId: null, companyName: null, detail: "Final", blockedReason: null },
    { id: "g2", name: "Draft resolution", companyId: null, companyName: null, detail: "Draft", blockedReason: reason },
  ],
};

describe("prefillBlockedReason", () => {
  it("gives the reason for a generated document that is not finalised", () => {
    expect(prefillBlockedReason(pickers, "g2", undefined)).toBe(reason);
  });
  it("is null for a finalised, unknown or absent document", () => {
    expect(prefillBlockedReason(pickers, "g1", undefined)).toBeNull();
    expect(prefillBlockedReason(pickers, "nope", undefined)).toBeNull();
    expect(prefillBlockedReason(pickers, undefined, undefined)).toBeNull();
  });
  it("ignores the generated id when a vault document is named", () => {
    expect(prefillBlockedReason(pickers, "g2", "v1")).toBeNull();
  });
});
