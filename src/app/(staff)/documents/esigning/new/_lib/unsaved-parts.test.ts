import { describe, expect, it } from "vitest";
import { initialWizardState } from "./initial-wizard-state";
import { unsavedParts } from "./unsaved-parts";
import type { WizardField, WizardState } from "./wizard-types";

const field = (signerId: string): WizardField => ({
  key: "f1",
  documentId: "d1",
  page: 1,
  signerId,
  kind: "SIGNATURE",
  rect: { x: 0, y: 0, width: 0.2, height: 0.05 },
  required: true,
  label: "",
});

function base(): WizardState {
  const state = initialWizardState(null, null);
  return {
    ...state,
    title: "Loan pack",
    signers: [
      { id: "s1", name: "Ann", role: "", email: "ann@example.test", address: "", contactId: null, officerId: null, group: "A" },
    ],
    copyTo: [{ id: "c1", name: "File", email: "file@example.test" }],
    fields: [field("s1")],
  };
}

describe("unsavedParts", () => {
  it("is clean when only server ids changed", () => {
    const saved = base();
    const now: WizardState = {
      ...saved,
      signers: saved.signers.map((s) => ({ ...s, id: "rec_123" })),
      copyTo: saved.copyTo.map((c) => ({ ...c, id: "rec_456" })),
      fields: [field("rec_123")],
    };
    expect(unsavedParts(saved, now)).toEqual({ title: false, recipients: false, fields: false, delivery: false });
  });

  it("detects a title change alone", () => {
    const saved = base();
    expect(unsavedParts(saved, { ...saved, title: "Loan pack 2" })).toEqual({ title: true, recipients: false, fields: false, delivery: false });
  });

  it("detects a signer change alone", () => {
    const saved = base();
    const now = { ...saved, signers: [{ ...saved.signers[0], email: "new@example.test" }] };
    expect(unsavedParts(saved, now)).toEqual({ title: false, recipients: true, fields: false, delivery: false });
  });

  it("detects a field change alone", () => {
    const saved = base();
    expect(unsavedParts(saved, { ...saved, fields: [] })).toEqual({ title: false, recipients: false, fields: true, delivery: false });
  });

  it("detects a delivery change alone", () => {
    const saved = base();
    const now = { ...saved, delivery: { ...saved.delivery, subject: "Please sign" } };
    expect(unsavedParts(saved, now)).toEqual({ title: false, recipients: false, fields: false, delivery: true });
  });
});
