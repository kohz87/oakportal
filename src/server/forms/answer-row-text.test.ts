import { describe, expect, it } from "vitest";
import { answerRowText } from "./answer-row-text";

describe("answerRowText", () => {
  it("reads keys as words and leaves blanks out", () => {
    expect(answerRowText({ fullName: "Mei Ling Tan", note: "" })).toBe("Full name: Mei Ling Tan");
  });
  it("never prints a drawn signature inside an entry as base64", () => {
    const text = answerRowText({ fullName: "Mei Ling Tan", signature: "data:image/png;base64,iVBORw0KGgo=" });
    expect(text).toBe("Full name: Mei Ling Tan, Signature: Drawn signature");
  });
});
