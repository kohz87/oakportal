import { describe, expect, it } from "vitest";
import { CONSENT_TEXT, consentText } from "./consent-text";

describe("consentText", () => {
  it("speaks of one document or of several", () => {
    expect(consentText(1)).toBe(CONSENT_TEXT);
    expect(consentText(1)).toContain("for this document.");
    expect(consentText(3)).toContain("for these documents.");
    expect(consentText(3)).not.toContain("this document");
  });
});
