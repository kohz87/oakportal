import { describe, expect, it } from "vitest";
import { checkStep } from "./check-step";
import { initialWizardState } from "./initial-wizard-state";
import type { WizardState } from "./wizard-types";

const document = { envelopeDocumentId: "d1", name: "ZZ Pack", pageCount: 1, hash: "zz", sourceLabel: "", sourceId: null, visibility: "EVERYONE" as const, companyId: null };
const signer = (id: string, email = id + "@example.com") => ({ id, name: "ZZ " + id, role: "Director", email, address: "", contactId: null, officerId: null, group: "A" as const });
const box = (signerId: string) => ({ key: signerId, documentId: "d1", page: 1, signerId, kind: "SIGNATURE" as const, rect: { x: 0, y: 0, width: 0.2, height: 0.1 }, required: true, label: "" });
const none = { unsignedBlocks: false, guessed: false };
const base = initialWizardState(null, null);
const state = (more: Partial<WizardState>): WizardState => ({ ...base, delivery: { ...base.delivery, method: "email" }, documents: [document], signers: [signer("a"), signer("b")], fields: [box("a"), box("b")], ...more });

describe("checkStep", () => {
  it("opens an envelope made elsewhere at the first step that needs somebody", () => {
    expect(checkStep(state({ documents: [] }), none)).toBe(1);
    expect(checkStep(state({ signers: [], fields: [] }), none)).toBe(2);
    // An email that is missing comes before the places.
    expect(checkStep(state({ signers: [signer("a"), signer("b", "")], fields: [] }), { unsignedBlocks: false, guessed: true })).toBe(2);
    expect(checkStep(state({ signers: [signer("a"), signer("b", "")] }), none, true)).toBe(5);
    expect(checkStep(state({ fields: [box("a")] }), none)).toBe(3);
    expect(checkStep(state({}), { ...none, guessed: true })).toBe(3);
    // A signature block nobody signs is named on Signers, whether the other places were guessed or not.
    for (const guessed of [false, true]) expect(checkStep(state({}), { unsignedBlocks: true, guessed })).toBe(2);
    expect(checkStep(state({ fields: [] }), { unsignedBlocks: true, guessed: false })).toBe(2);
  });

  it("opens it at the check before sending when nothing does", () => expect(checkStep(state({}), none)).toBe(5));
});
