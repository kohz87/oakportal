import { describe, expect, it } from "vitest";
import { receiptText } from "./receipt-text";

describe("receiptText", () => {
  it("uses the plain words when the form sets none", () => {
    expect(receiptText({ successTitle: null, successMessage: null }, { formTitle: "Harbourline intake", reference: "A1B2C3D4" })).toEqual({
      heading: "Thank you",
      message: "We have received your answers for Harbourline intake.",
    });
  });

  it("uses the form's own title and puts the reference into the message", () => {
    const text = receiptText({ successTitle: "Declaration received", successMessage: "Reference: {reference}. We will review it." }, { formTitle: "x", reference: "A1B2C3D4" });
    expect(text).toEqual({ heading: "Declaration received", message: "Reference: A1B2C3D4. We will review it." });
  });

  it("takes {reference} out when there is no valid receipt", () => {
    const text = receiptText({ successTitle: null, successMessage: "Your reference is {reference}, keep it." }, { formTitle: "x", reference: null });
    expect(text.message).toBe("Your reference is , keep it.");
    expect(text.message).not.toContain("{");
  });
});
