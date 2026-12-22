import { describe, expect, it } from "vitest";
import type { SendProblem } from "../actions/send-problem";
import { problemTarget } from "./problem-target";
import type { WizardDocument } from "./wizard-types";

const doc = (envelopeDocumentId: string): WizardDocument => ({ envelopeDocumentId, name: "Lease.pdf", pageCount: 2, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE", companyId: null });
const state = { documents: [doc("d1"), doc("d2")] };
const problem = (code: string, extra: Partial<SendProblem> = {}): SendProblem => ({ code, message: code, ...extra });

describe("problemTarget", () => {
  it("sends no documents to step 1", () => {
    expect(problemTarget(problem("NO_DOCUMENTS"), state)).toEqual({ step: 1, patch: {}, focusId: "wizard-documents" });
  });

  it("sends a document that changed since it was added to step 1, where it can be taken out", () => {
    expect(problemTarget(problem("DOCUMENT_CHANGED", { envelopeDocumentId: "d2" }), state)?.step).toBe(1);
  });

  it("sends no signers to step 2", () => {
    expect(problemTarget(problem("NO_SIGNERS"), state)).toEqual({ step: 2, patch: {}, focusId: "wizard-signers" });
  });

  it("sends a signer's email, group or order problem to that signer's card on step 2", () => {
    for (const code of ["EMAIL_REQUIRED", "ACCESS_CODE_EMAIL_REQUIRED", "GROUP_MISSING", "SIGNING_ORDER_MISSING"]) {
      expect(problemTarget(problem(code, { recipientId: "r9" }), state)).toEqual({ step: 2, patch: {}, focusId: "signer-r9" });
    }
    expect(problemTarget(problem("GROUP_MISSING"), state)?.focusId).toBe("wizard-signers");
  });

  it("sends a document without a signer to its page on step 3", () => {
    expect(problemTarget(problem("DOCUMENT_WITHOUT_SIGNER", { envelopeDocumentId: "d2" }), state)).toEqual({
      step: 3,
      patch: { documentIndex: 1, page: 1, selectedFieldKey: null, tool: "SIGNATURE" },
      focusId: "wizard-page",
    });
  });

  it("uses document 0 for a document it does not know", () => {
    expect(problemTarget(problem("DOCUMENT_WITHOUT_SIGNER", { envelopeDocumentId: "nope" }), state)?.patch.documentIndex).toBe(0);
  });

  it("sends a missing signature to the signer on step 3", () => {
    expect(problemTarget(problem("SIGNATURE_MISSING", { recipientId: "r1" }), state)).toEqual({
      step: 3,
      patch: { activeSignerId: "r1", selectedFieldKey: null, tool: "SIGNATURE" },
      focusId: "wizard-page",
    });
  });

  it("sends an expired expiry date to step 4", () => {
    expect(problemTarget(problem("EXPIRY_PASSED"), state)).toEqual({ step: 4, patch: {}, focusId: "wizard-expiry" });
  });

  it("gives null for a problem with no place to fix it", () => {
    expect(problemTarget(problem("NOT_DRAFT"), state)).toBeNull();
  });
});
