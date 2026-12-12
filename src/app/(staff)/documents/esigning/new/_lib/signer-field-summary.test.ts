import { describe, expect, it } from "vitest";
import { signerFieldSummary } from "./signer-field-summary";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("signerFieldSummary", () => {
  it("counts nothing for a signer with no fields", () => {
    expect(signerFieldSummary([], "a")).toEqual({ count: 0, hasSignature: false });
  });

  it("counts a date but no signature", () => {
    expect(signerFieldSummary([f("1", { kind: "DATE_SIGNED" })], "a")).toEqual({ count: 1, hasSignature: false });
  });

  it("finds a signature among the signer's own fields only", () => {
    expect(signerFieldSummary([f("1"), f("2", { signerId: "b", kind: "DATE_SIGNED" })], "a")).toEqual({ count: 1, hasSignature: true });
  });
});
