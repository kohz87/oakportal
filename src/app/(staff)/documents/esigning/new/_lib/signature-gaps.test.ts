import { describe, expect, it } from "vitest";
import type { WizardDocument, WizardField, WizardSigner } from "./wizard-types";
import { signatureGaps } from "./signature-gaps";
import { canOpenStep } from "./can-open-step";
import type { WizardState } from "./wizard-types";

const doc: WizardDocument = { envelopeDocumentId: "d1", name: "Loan agreement.pdf", pageCount: 3, sourceLabel: "Vault", sourceId: null, visibility: "EVERYONE" };
const signer: WizardSigner = {
  id: "r1",
  name: "Mei Ling Tan",
  role: "Director",
  email: "",
  address: "",
  contactId: null,
  officerId: null,
  group: "A",
  documentIds: ["d1"],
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
  it("reports a signer with no signature field", () => {
    expect(signatureGaps([doc], [signer], [])).toEqual(["Mei Ling Tan in Loan agreement"]);
  });

  it("is empty once every signer has a signature", () => {
    expect(signatureGaps([doc], [signer], [signature])).toEqual([]);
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
      remindBeforeExpiry: false,
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      attachCertificate: true,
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
