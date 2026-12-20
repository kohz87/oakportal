import { describe, expect, it } from "vitest";
import { signatureAnswerText } from "./signature-answer-text";

describe("signatureAnswerText", () => {
  it("says Drawn signature for an image data URL only", () => {
    expect(signatureAnswerText("data:image/png;base64,iVBORw0KGgo=")).toBe("Drawn signature");
    expect(signatureAnswerText("  DATA:IMAGE/JPEG;base64,/9j/4AAQ")).toBe("Drawn signature");
  });
  it("does not call other data text a drawing", () => {
    expect(signatureAnswerText("data:text/html,x")).toBe("Signature could not be shown");
    expect(signatureAnswerText("data:,hello")).toBe("Signature could not be shown");
  });
  it("leaves a typed name to be shown as typed", () => {
    expect(signatureAnswerText("Mei Ling Tan")).toBeNull();
    expect(signatureAnswerText("  Made Up  ")).toBeNull();
    expect(signatureAnswerText("")).toBeNull();
  });
});
