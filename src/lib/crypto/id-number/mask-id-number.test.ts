import { describe, expect, it } from "vitest";
import { idNumberLast4 } from "./id-number-last4";
import { idNumberPrefix } from "./id-number-prefix";
import { maskIdNumber } from "./mask-id-number";

function maskOf(value: string): string | null {
  return maskIdNumber(idNumberPrefix(value), idNumberLast4(value));
}

describe("maskIdNumber", () => {
  it("shows the first character and last four of a long number", () => {
    expect(maskOf("S1234567D")).toBe("S••••567D");
  });

  it("normalizes before masking", () => {
    expect(maskOf("s 123-4567 d")).toBe("S••••567D");
  });

  it("hides the first character of short numbers", () => {
    expect(maskOf("ABCDE")).toBe("••••BCDE");
  });

  it("hides everything when fewer than four characters", () => {
    expect(maskOf("ab")).toBe("••••");
  });

  it("returns null without a stored last4", () => {
    expect(maskIdNumber(null, null)).toBeNull();
  });
});
