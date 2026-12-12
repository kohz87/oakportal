import { describe, expect, it } from "vitest";
import { auditActionTitle } from "./audit-action-title";

describe("auditActionTitle", () => {
  it("says a signing link was shown, not copied", () => {
    expect(auditActionTitle("ESIGNING_LINK_COPIED")).toBe("Signing link shown to staff");
  });

  it("puts any other action code into words", () => {
    expect(auditActionTitle("SIGN_IN_FAILED")).toBe("Sign in failed");
  });
});
