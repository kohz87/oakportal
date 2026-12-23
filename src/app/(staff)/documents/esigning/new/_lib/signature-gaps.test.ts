import { describe, expect, it } from "vitest";
import type { WizardDocument, WizardField, WizardSigner } from "./wizard-types";
import { signatureGaps } from "./signature-gaps";
import { canOpenStep } from "./can-open-step";
import type { WizardState } from "./wizard-types";

const doc: WizardDocument = { envelopeDocumentId: "d1", name: "Loan agreement.pdf", pageCount: 3, hash: "zz", sourceLabel: "Vault", sourceId: null, visibility: "EVERYONE", companyId: null };
const signer: WizardSigner = {
  id: "r1",
  name: "Mei Ling Tan",
  role: "Director",
  email: "",
  address: "",
  contactId: null,
  officerId: null,
  group: "A",
};
const signature: WizardField = {
  key: "f1",
  documentId: "d1",
  page: 3,
  signerId: "r1",
  required: true,
  label: "",
  kind: "SIGNATURE",
  rect: { x: 0.1, y: 0.8, width: 0.3, height: 0.07 },
};

describe("signatureGaps", () => {
  it("reports a signer with no signature field anywhere, and a document with none", () => {
    expect(signatureGaps([doc], [signer], [])).toEqual(["Mei Ling Tan needs a signature field.", "Loan agreement needs a signature field."]);
  });

  it("is empty once every signer and every document has a signature", () => {
    expect(signatureGaps([doc], [signer], [signature])).toEqual([]);
  });

  it("asks nothing of a document that goes along to be read", () => {
    const letter = { ...doc, envelopeDocumentId: "d2", name: "Cover letter.pdf" };
    expect(signatureGaps([doc, { ...letter, toRead: true }], [signer], [signature])).toEqual([]);
    expect(signatureGaps([doc, letter], [signer], [signature])).toEqual(["Cover letter needs a signature field."]);
  });

  it("asks each signer for one signature somewhere, not one on every document", () => {
    const annex = { ...doc, envelopeDocumentId: "d2", name: "Annex.pdf" };
    const other = { ...signer, id: "r2", name: "Ravi Kumar" };
    const fields = [signature, { ...signature, key: "f2", documentId: "d2", signerId: "r2" }];
    expect(signatureGaps([doc, annex], [signer, other], fields)).toEqual([]);
  });
});

describe("canOpenStep", () => {
  const base: WizardState = {
    envelopeId: "e1",
    title: "Loan agreement",
    companyId: null,
    companyName: null,
    step: 1,
    documents: [doc],
    signers: [signer],
    copyTo: [],
    order: "Parallel",
    fields: [],
    delivery: {
      method: "link",
      subject: "",
      message: "",
      access: "code",
      expiryDays: 14,
      remindersOn: false,
      everyDays: 3,
      maxReminders: 5,
      remindBeforeDays: null,
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      saveToSharePoint: true,
    },
    documentIndex: 0,
    page: 1,
    tool: "SIGNATURE",
    activeSignerId: null,
    selectedFieldKey: null,
  };

  it("blocks delivery until every signer has a signature", () => {
    expect(canOpenStep(base, 4)).toBe(false);
    expect(canOpenStep({ ...base, fields: [signature] }, 4)).toBe(true);
  });

  it("blocks signers when there are no documents", () => {
    expect(canOpenStep({ ...base, documents: [] }, 2)).toBe(false);
  });
});
