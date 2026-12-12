import { describe, expect, it } from "vitest";
import type { EnvelopeViewField } from "./envelope-view-data";
import { fieldInputs } from "./field-inputs";
import { placeField } from "./place-field";
import { toWizardFields } from "./to-wizard-fields";

function viewField(over: Partial<EnvelopeViewField>): EnvelopeViewField {
  return {
    id: "f1",
    envelopeDocumentId: "doc-1",
    recipientId: "rec-1",
    page: 1,
    x: 0.1,
    y: 0.2,
    width: 0.3,
    height: 0.05,
    type: "TEXT",
    required: false,
    label: "Director",
    ...over,
  };
}

describe("wizard fields keep required and label", () => {
  it("keeps a stored required flag and label on the wizard field, and passes them to the save", () => {
    const [field] = toWizardFields([viewField({ required: false, label: "Director" })]);
    expect(field).toMatchObject({ required: false, label: "Director" });
    expect(fieldInputs([field!])[0]).toMatchObject({ required: false, label: "Director" });
  });

  it("gives an empty label when the stored label is null", () => {
    const [field] = toWizardFields([viewField({ label: null })]);
    expect(field).toMatchObject({ label: "" });
  });

  it("keeps a stored checkbox that is required (resume)", () => {
    const [field] = toWizardFields([viewField({ type: "CHECKBOX", required: true, label: "I agree" })]);
    expect(field).toMatchObject({ kind: "CHECKBOX", required: true, label: "I agree" });
  });

  it("makes a newly placed checkbox required with no label", () => {
    const field = placeField({ pointX: 0.5, pointY: 0.5, kind: "CHECKBOX", documentId: "doc-1", page: 1, signerId: "rec-1" });
    expect(field).toMatchObject({ required: true, label: "" });
  });
});
