import { describe, expect, it } from "vitest";
import { pageMarks } from "./page-marks";
import type { WizardField, WizardSigner } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });
const signer = (id: string): WizardSigner => ({ id, name: id, role: "Signer", email: "", address: "", contactId: null, officerId: null, group: "A" });

describe("pageMarks", () => {
  const signers = [signer("a"), signer("b")];

  it("groups one document's fields by page in each signer's colour", () => {
    const fields = [f("1", { signerId: "a" }), f("2", { signerId: "b", page: 2 }), f("3", { documentId: "d2", signerId: "b" })];
    const marks = pageMarks(fields, signers, "d1");
    expect([...marks.keys()]).toEqual([1, 2]);
    expect(marks.get(1)![0].colour).toBe("var(--signer-0)");
    expect(marks.get(2)![0].colour).toBe("var(--signer-1)");
  });

  it("is empty when there are no fields", () => {
    expect(pageMarks([], signers, "d1").size).toBe(0);
  });
});
