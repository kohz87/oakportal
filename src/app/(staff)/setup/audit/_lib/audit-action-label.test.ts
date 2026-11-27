import { describe, expect, it } from "vitest";
import { auditActionLabel } from "./audit-action-label";

describe("auditActionLabel", () => {
  it("uses the table first", () => {
    expect(auditActionLabel("SIGN_IN")).toBe("Sign-in");
  });
  it("matches whole words only, so ASSIGNED is not Signed", () => {
    expect(auditActionLabel("CLIENT_SERVICE_ASSIGNED")).toBe("Assigned");
    expect(auditActionLabel("ENVELOPE_SIGNED")).toBe("Signed");
  });
  it("spells Finalized as the app does", () => {
    expect(auditActionLabel("DOCUMENT_FINALISED")).toBe("Finalized");
  });
  it("falls back to the last word", () => {
    expect(auditActionLabel("SOMETHING_ODD")).toBe("Odd");
  });
});
