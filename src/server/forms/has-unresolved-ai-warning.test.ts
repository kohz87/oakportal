import { describe, expect, it } from "vitest";
import { hasUnresolvedAiWarning } from "./has-unresolved-ai-warning";

const base = { status: "completed" as const, reviewRequired: true, warningSignature: "sig_ZZ_1", resolvedWarningSignature: null };

describe("hasUnresolvedAiWarning (Oakcloud's rule)", () => {
  it("is false with no review, or one not completed, or one that needs no follow-up", () => {
    expect(hasUnresolvedAiWarning(null)).toBe(false);
    expect(hasUnresolvedAiWarning({ ...base, status: "failed" })).toBe(false);
    expect(hasUnresolvedAiWarning({ ...base, status: "queued" })).toBe(false);
    expect(hasUnresolvedAiWarning({ ...base, reviewRequired: false, warningSignature: null })).toBe(false);
  });

  it("is true for a completed follow-up with no signature, or not resolved at this signature", () => {
    expect(hasUnresolvedAiWarning({ ...base, warningSignature: null })).toBe(true);
    expect(hasUnresolvedAiWarning(base)).toBe(true);
    expect(hasUnresolvedAiWarning({ ...base, resolvedWarningSignature: "older_ZZ" })).toBe(true);
  });

  it("is false once resolved at this signature", () => {
    expect(hasUnresolvedAiWarning({ ...base, resolvedWarningSignature: "sig_ZZ_1" })).toBe(false);
  });
});
