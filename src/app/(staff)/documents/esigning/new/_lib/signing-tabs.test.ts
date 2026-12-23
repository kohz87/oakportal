import { describe, expect, it } from "vitest";
import { signingTabs } from "./signing-tabs";

type Args = Parameters<typeof signingTabs>;
const documents = ["a", "b", "c"].map((id) => ({ envelopeDocumentId: id, name: "ZZ " + id, toRead: id === "c" })) as unknown as Args[0];
const signers = [{ id: "s", name: "ZZ Tan" }] as unknown as Args[1];
const field = (kind: string, documentId: string, signerId = "s") => ({ kind, documentId, signerId });

describe("the tabs of Place fields", () => {
  it("a document is orange until a signer of the envelope has a signature field on it, and one to read needs none", () => {
    const fields = [field("SIGNATURE", "a"), field("INITIALS", "b"), field("SIGNATURE", "b", "gone")] as unknown as Args[2];
    expect(signingTabs(documents, signers, fields)).toEqual([
      { id: "a", name: "ZZ a", state: "done", note: "Signature placed" },
      { id: "b", name: "ZZ b", state: "todo", note: "No signature field yet" },
      { id: "c", name: "ZZ c", state: "none", note: "To read" },
    ]);
  });
});
