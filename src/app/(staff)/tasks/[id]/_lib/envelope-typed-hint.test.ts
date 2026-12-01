import { describe, expect, it } from "vitest";
import { envelopeTypedHint } from "./envelope-typed-hint";

describe("envelopeTypedHint", () => {
  it("explains an internal task", () => {
    expect(envelopeTypedHint("internal")).toContain("no company");
  });
  it("does not send a person without access to E-signing to copy the ID from there", () => {
    expect(envelopeTypedHint("no-access")).not.toContain("page address");
    expect(envelopeTypedHint("no-access")).toContain("cannot open E-signing");
  });
  it("says the list could not load", () => {
    expect(envelopeTypedHint("error")).toContain("could not be loaded");
    expect(envelopeTypedHint(null)).toContain("could not be loaded");
  });
});
