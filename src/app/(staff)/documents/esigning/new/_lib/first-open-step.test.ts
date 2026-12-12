import { describe, expect, it } from "vitest";
import type { EnvelopeViewData } from "./envelope-view-data";
import { toWizardState } from "./to-wizard-state";

const recipient = (id: string, name: string) => ({
  id, name, email: "", role: "Director", address: "", contactId: null, officerId: null,
  type: "SIGNER" as const, signingGroup: null, signingOrder: null, requiresAccessCode: false,
});
const field = (recipientId: string) => ({
  id: "f-" + recipientId, envelopeDocumentId: "d1", recipientId, page: 1, x: 0, y: 0, width: 0.2, height: 0.05, type: "SIGNATURE", required: true, label: null,
});
const view = (signed: string[]): EnvelopeViewData => ({
  id: "e1", title: "Pack", status: "DRAFT", companyId: null, companyName: null, signingOrder: "PARALLEL",
  documents: [{ id: "d1", fileName: "Pack.pdf", pageCount: 1, sourceKind: "UPLOAD", sourceId: null, visibility: "EVERYONE", companyId: null }],
  recipients: [recipient("r1", "Ann"), recipient("r2", "Ben")],
  fields: signed.map(field),
  delivery: {
    deliveryMethod: "SHARE_LINK", emailSubject: null, emailMessage: null, expiryDays: 14, expiresAt: null, remindBeforeExpiry: false, remindersEnabled: false,
    reminderEveryDays: null, reminderMaxCount: null, notifySignersOnCompletion: true, copyCcOnCompletion: true, attachCertificate: true, saveToSharePoint: false,
  },
});

describe("where a saved draft reopens", () => {
  it("is step 3 while one of two signers has no signature field", () => {
    expect(toWizardState(view(["r1"])).step).toBe(3);
  });

  it("is step 4 once everyone has one", () => {
    expect(toWizardState(view(["r1", "r2"])).step).toBe(4);
  });
});
