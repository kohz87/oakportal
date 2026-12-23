import { describe, expect, it } from "vitest";
import { documentsWithoutSignature } from "./documents-without-signature";
import type { WizardDocument, WizardField, WizardSigner } from "./wizard-types";

const doc = (id: string): WizardDocument => ({
  envelopeDocumentId: id,
  name: "ZZ UX TEST " + id + ".pdf",
  pageCount: 2, hash: "zz",
  sourceLabel: "Upload",
  sourceId: null,
  visibility: "EVERYONE",
  companyId: null,
});
const signer = (id: string): WizardSigner => ({
  id,
  name: "ZZ UX TEST " + id,
  role: "",
  email: "signer@example.com",
  address: "",
  contactId: null,
  officerId: null,
  group: "A",
});
const field = (documentId: string, signerId: string, kind: WizardField["kind"]): WizardField => ({
  key: documentId + signerId + kind,
  documentId,
  page: 1,
  signerId,
  kind,
  rect: { x: 0.1, y: 0.1, width: 0.3, height: 0.06 },
  required: true,
} as WizardField);

const documents = [doc("D1"), doc("D2")];
const signers = [signer("S1")];

describe("documentsWithoutSignature", () => {
  it("leaves out a document that goes along to be read", () => {
    expect([...documentsWithoutSignature([doc("D1"), { ...doc("D2"), toRead: true }], signers, [])]).toEqual(["D1"]);
  });

  it("returns every document when there are no fields", () => {
    expect([...documentsWithoutSignature(documents, signers, [])].sort()).toEqual(["D1", "D2"]);
  });

  it("a signature clears only its own document", () => {
    const result = documentsWithoutSignature(documents, signers, [field("D1", "S1", "SIGNATURE")]);
    expect([...result]).toEqual(["D2"]);
  });

  it("initials do not clear a document", () => {
    const result = documentsWithoutSignature(documents, signers, [field("D1", "S1", "INITIALS")]);
    expect([...result].sort()).toEqual(["D1", "D2"]);
  });

  it("a signature of a removed signer does not clear it", () => {
    const result = documentsWithoutSignature(documents, signers, [field("D1", "S9", "SIGNATURE")]);
    expect([...result].sort()).toEqual(["D1", "D2"]);
  });
});
