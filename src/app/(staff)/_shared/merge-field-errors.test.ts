import { describe, expect, it } from "vitest";
import { mergeFieldErrors } from "./merge-field-errors";

describe("mergeFieldErrors", () => {
  it("adds fields and keeps each message once", () => {
    const into = { name: ["Enter a name."] };
    mergeFieldErrors(into, { name: ["Enter a name.", "Too long."], email: ["Enter a valid email address."] });
    expect(into).toEqual({ name: ["Enter a name.", "Too long."], email: ["Enter a valid email address."] });
  });
});
