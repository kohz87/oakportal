import { describe, expect, it } from "vitest";
import { hasUnsignedAnswers } from "./has-unsigned-answers";
import type { SigningAnswers } from "./signing-model";

const initial: SigningAnswers = { fields: { a: "Kopi Lane" }, signature: "", initials: "" };

describe("hasUnsignedAnswers", () => {
  it("is false while nothing differs from the loaded answers", () => {
    expect(hasUnsignedAnswers({ ...initial, fields: { a: "Kopi Lane" } }, initial)).toBe(false);
  });

  it("is true when a text answer changes", () => {
    expect(hasUnsignedAnswers({ ...initial, fields: { a: "Kopi Lane Pte" } }, initial)).toBe(true);
  });

  it("is true when a picture is added", () => {
    expect(hasUnsignedAnswers({ ...initial, signature: "data:image/png;base64,AAAA" }, initial)).toBe(true);
    expect(hasUnsignedAnswers({ ...initial, initials: "data:image/png;base64,AAAA" }, initial)).toBe(true);
  });

  it("is true when a stored picture is removed, so the removal is saved", () => {
    expect(hasUnsignedAnswers(initial, { ...initial, signature: "data:image/png;base64,AAAA" })).toBe(true);
  });
});
