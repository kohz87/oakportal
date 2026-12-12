import { describe, expect, it } from "vitest";
import { problemFocusId } from "./problem-focus-id";

describe("problemFocusId", () => {
  const own = new Set(["a", "b", "s"]);
  it("takes the first listed problem that is one of this signer's fields", () => {
    expect(problemFocusId([{ fieldId: "stranger", why: "long" }, { fieldId: "b", why: "long" }, { fieldId: "a", why: "tick" }], own)).toBe("b");
  });
  it("sends a missing signature or initials to the box itself", () => {
    expect(problemFocusId([{ fieldId: "s", why: "signature" }], own)).toBe("s");
    expect(problemFocusId([{ fieldId: "s", why: "initials" }], own)).toBe("s");
  });
  it("focuses nothing without a problem", () => {
    expect(problemFocusId([], own)).toBeNull();
  });
});
