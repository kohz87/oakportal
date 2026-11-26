import { describe, expect, it } from "vitest";
import { defaultEnvelopeTitle } from "./default-title";

describe("defaultEnvelopeTitle", () => {
  it("uses the first document name without its extension", () => {
    expect(defaultEnvelopeTitle(["Loan agreement.pdf"])).toBe("Loan agreement");
  });

  it("counts the other documents", () => {
    expect(defaultEnvelopeTitle(["Consent letter.docx", "Share transfer.pdf", "Minutes.pdf"])).toBe(
      "Consent letter and 2 more",
    );
  });

  it("has a fallback for no documents", () => {
    expect(defaultEnvelopeTitle([])).toBe("New envelope");
  });
});
