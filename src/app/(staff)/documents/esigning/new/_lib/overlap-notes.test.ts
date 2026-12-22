import { describe, expect, it } from "vitest";
import { overlapNotes } from "./overlap-notes";
import type { WizardDocument, WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });
const doc = (name: string, envelopeDocumentId: string): WizardDocument => ({ envelopeDocumentId, name, pageCount: 3, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE", companyId: null });

describe("overlapNotes", () => {
  it("gives one line for a page where two fields overlap", () => {
    const fields = [f("1", { page: 2 }), f("2", { page: 2 })];
    expect(overlapNotes([doc("Lease.pdf", "d1")], fields)).toEqual([{ documentIndex: 0, page: 2, message: "Lease, page 2: some fields overlap." }]);
  });

  it("gives one line per page, however many fields overlap there", () => {
    const fields = [f("1"), f("2"), f("3")];
    expect(overlapNotes([doc("Lease.pdf", "d1")], fields)).toHaveLength(1);
  });

  it("gives nothing when no fields overlap", () => {
    expect(overlapNotes([doc("Lease.pdf", "d1")], [f("1")])).toEqual([]);
  });
});
