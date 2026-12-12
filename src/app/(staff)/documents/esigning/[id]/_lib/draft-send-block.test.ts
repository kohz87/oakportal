import { describe, expect, it } from "vitest";
import { draftSendBlock } from "./draft-send-block";

describe("draftSendBlock", () => {
  it("asks for both when the draft is empty", () => {
    expect(draftSendBlock({ documents: [], recipients: [] })).toBe("Add a document and a signer first.");
  });
  it("asks for a signer when only copies are listed", () => {
    expect(draftSendBlock({ documents: [{}], recipients: [{ type: "CC" }] })).toBe("Add a signer first.");
  });
  it("asks for a document when there are signers only", () => {
    expect(draftSendBlock({ documents: [], recipients: [{ type: "SIGNER" }] })).toBe("Add a document first.");
  });
  it("lets a draft with a document and a signer go", () => {
    expect(draftSendBlock({ documents: [{}], recipients: [{ type: "SIGNER" }] })).toBeNull();
  });
  it("says when a fixed expiry date has passed, but not for a number of days", () => {
    const ready = { documents: [{}], recipients: [{ type: "SIGNER" }], expiresAt: new Date("2026-12-11T06:00:00Z") };
    const now = new Date("2026-12-12T02:00:00Z");
    expect(draftSendBlock({ ...ready, expiryDays: null }, now)).toBe("The expiry date, 11 Dec 2026, 14:00 SGT, has passed. Choose a new expiry first.");
    expect(draftSendBlock({ ...ready, expiryDays: 7 }, now)).toBeNull();
  });
});
