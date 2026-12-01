import { describe, expect, it } from "vitest";
import { fieldSummary } from "./field-summary";
import type { WizardSigner } from "./wizard-types";

const signer = { id: "s1", name: "Ana Lim" } as WizardSigner;

describe("fieldSummary", () => {
  it("names the field type and the signer", () => {
    expect(fieldSummary("SIGNATURE", [signer], "s1")).toBe("Signature for Ana Lim");
    expect(fieldSummary("DATE_SIGNED", [signer], "s1")).toBe("Date signed for Ana Lim");
  });

  it("falls back when the signer is gone", () => {
    expect(fieldSummary("INITIALS", [signer], "nope")).toBe("Initials for signer");
  });
});
