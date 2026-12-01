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
});
