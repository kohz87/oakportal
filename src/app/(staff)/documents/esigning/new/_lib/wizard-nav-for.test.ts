import { describe, expect, it } from "vitest";
import { initialWizardState } from "./initial-wizard-state";
import { wizardNavFor } from "./wizard-nav-for";
import type { WizardDocument, WizardField, WizardSigner, WizardState } from "./wizard-types";

const doc = (id: string, name: string): WizardDocument => ({
  envelopeDocumentId: id,
  name,
  pageCount: 1, hash: "zz",
  sourceLabel: "Vault",
  sourceId: null,
  visibility: "EVERYONE", companyId: null,
});
const signer = (id: string, name: string): WizardSigner => ({
  id,
  name,
  role: "",
  email: "",
  address: "",
  contactId: null,
  officerId: null,
  group: "A",
});
const signature = (documentId: string, signerId: string): WizardField => ({
  key: documentId + signerId,
  documentId,
  page: 1,
  signerId,
  kind: "SIGNATURE",
  rect: { x: 0, y: 0, width: 0.2, height: 0.05 },
  required: true,
  label: "",
});

function at(step: 1 | 2 | 3 | 4 | 5, patch: Partial<WizardState> = {}): WizardState {
  return { ...initialWizardState(null, null), step, ...patch };
}

describe("wizardNavFor", () => {
  it("step 1 has no Back and needs a document", () => {
    expect(wizardNavFor(at(1), false)).toEqual({ back: null, primaryLabel: "Next: signers", shortLabel: "Next", reason: "Add at least one document." });
    const withDoc = at(1, { documents: [doc("d1", "Loan.pdf")] });
    expect(wizardNavFor(withDoc, false)).toEqual({ back: null, primaryLabel: "Next: signers", shortLabel: "Next", reason: null });
  });

  it("step 2 goes back to step 1 and needs a signer", () => {
    expect(wizardNavFor(at(2), false)).toEqual({ back: 1, primaryLabel: "Next: place fields", shortLabel: "Next", reason: "Add at least one signer." });
    const ready = at(2, { signers: [signer("s1", "Mei Ling Tan")] });
    expect(wizardNavFor(ready, false).reason).toBeNull();
  });

  it("step 3 names the first missing signature and counts the rest", () => {
    const documents = [doc("d1", "Loan.pdf"), doc("d2", "Deed.pdf")];
    const signers = [signer("s1", "Ann"), signer("s2", "Ben"), signer("s3", "Cy")];
    const none = at(3, { documents, signers, fields: [] });
    expect(wizardNavFor(none, false)).toEqual({
      back: 2,
      primaryLabel: "Next: delivery and rules",
      shortLabel: "Next",
      reason: "Ann needs a signature field. 4 more after that.",
    });
    const signed = at(3, {
      documents,
      signers,
      fields: [signature("d1", "s1"), signature("d2", "s1"), signature("d1", "s2"), signature("d2", "s2"), signature("d1", "s3")],
    });
    expect(wizardNavFor(signed, false)).toEqual({ back: 2, primaryLabel: "Next: delivery and rules", shortLabel: "Next", reason: null });
  });

  it("step 4 goes back to step 3, with Next: review and no reason", () => {
    expect(wizardNavFor(at(4), false)).toEqual({ back: 3, primaryLabel: "Next: review", shortLabel: "Next", reason: null });
  });

  it("step 5 names the send, never refuses for problems, and is busy while saving", () => {
    const signers = [signer("s1", "Ann"), signer("s2", "Ben")];
    const link = at(5, { signers });
    expect(wizardNavFor(link, false)).toEqual({ back: 4, primaryLabel: "Create signing links", shortLabel: "Signing links", reason: null });
    const email = at(5, { signers, delivery: { ...link.delivery, method: "email" } });
    expect(wizardNavFor(email, false).primaryLabel).toBe("Send to 2 signers");
    const one = at(5, { signers: [signers[0]], delivery: { ...link.delivery, method: "email" } });
    expect(wizardNavFor(one, false).primaryLabel).toBe("Send to 1 signer");
    expect(wizardNavFor(link, true).reason).toBe("Wait until this has finished");
  });

  // Regression (GI, C): it said "Send to 2 signers" where email is not set up, and only after sending that nobody was emailed.
  it("step 5 promises only links where email is not set up, whatever was chosen", () => {
    const link = at(5, { signers: [signer("s1", "Ann")] });
    for (const method of ["link", "email"] as const) {
      expect(wizardNavFor({ ...link, delivery: { ...link.delivery, method } }, false, true)).toEqual({ back: 4, primaryLabel: "Get the links to send yourself", shortLabel: "Get the links", reason: null });
    }
    expect(wizardNavFor(link, true, true).reason).toBe("Wait until this has finished");
  });

  it("busy wins over every other reason", () => {
    expect(wizardNavFor(at(1), true)).toEqual({ back: null, primaryLabel: "Next: signers", shortLabel: "Next", reason: "Wait until this has finished" });
  });
});
