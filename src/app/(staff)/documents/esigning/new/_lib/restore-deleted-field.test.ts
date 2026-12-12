import { describe, expect, it } from "vitest";
import { restoreDeletedField } from "./restore-deleted-field";
import type { WizardField, WizardSigner, WizardState } from "./wizard-types";

const field = (key: string, page = 1, documentId = "d1", signerId = "s1"): WizardField => ({
  key,
  documentId,
  page,
  signerId,
  required: true,
  label: "",
  kind: "SIGNATURE",
  rect: { x: 0.1, y: 0.1, width: 0.3, height: 0.07 },
});

function stateWith(overrides: Partial<WizardState> = {}): WizardState {
  return {
    step: 3,
    documents: [{ envelopeDocumentId: "d0" }, { envelopeDocumentId: "d1" }],
    signers: [{ id: "s1", documentIds: ["d1"] } as WizardSigner],
    fields: [field("a"), field("c")],
    documentIndex: 0,
    page: 1,
    selectedFieldKey: null,
    ...overrides,
  } as WizardState;
}

describe("restoreDeletedField", () => {
  it("puts the field back in place and moves the view to it", () => {
    const patch = restoreDeletedField(stateWith({ page: 4 }), field("b", 2), 1);
    expect(patch?.fields.map((f) => f.key)).toEqual(["a", "b", "c"]);
    expect(patch).toMatchObject({ documentIndex: 1, page: 2, selectedFieldKey: "b" });
  });

  it("keeps edits made after the delete", () => {
    const patch = restoreDeletedField(stateWith({ fields: [field("c"), field("n")] }), field("b"), 0);
    expect(patch?.fields.map((f) => f.key)).toEqual(["b", "c", "n"]);
  });

  it("does nothing once the person has left step 3", () => {
    expect(restoreDeletedField(stateWith({ step: 4 }), field("b"), 0)).toBeNull();
  });

  it("does nothing when the document was removed", () => {
    expect(restoreDeletedField(stateWith({ documents: [{ envelopeDocumentId: "d0" }] as WizardState["documents"] }), field("b"), 0)).toBeNull();
  });

  it("does nothing when the signer was removed or no longer signs that document", () => {
    expect(restoreDeletedField(stateWith({ signers: [] }), field("b"), 0)).toBeNull();
    expect(restoreDeletedField(stateWith({ signers: [{ id: "s1", documentIds: ["d0"] } as WizardSigner] }), field("b"), 0)).toBeNull();
  });
});
