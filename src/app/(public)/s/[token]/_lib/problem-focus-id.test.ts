import { describe, expect, it } from "vitest";
import { problemFocusId } from "./problem-focus-id";

describe("problemFocusId", () => {
  const own = new Set(["a", "b", "s"]);
  it("takes the first listed problem that is one of this signer's fields", () => {
    expect(problemFocusId([{ fieldId: "stranger", why: "long" }, { fieldId: "b", why: "long" }, { fieldId: "a", why: "tick" }], own)).toBe("answer-b");
  });
  it("sends a missing signature to the signature area", () => {
    expect(problemFocusId([{ fieldId: "s", why: "signature" }], own)).toBe("signature-area");
  });
  it("sends missing initials to the initials area", () => {
    expect(problemFocusId([{ fieldId: "s", why: "initials" }], own)).toBe("initials-area");
  });
  it("focuses nothing without a problem", () => {
    expect(problemFocusId([], own)).toBeNull();
  });
});
