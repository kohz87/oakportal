import { describe, expect, it } from "vitest";
import { idNumberLast4 } from "./id-number-last4";
import { idNumberPrefix } from "./id-number-prefix";
import { maskIdNumber } from "./mask-id-number";

function maskOf(value: string): string | null {
  return maskIdNumber(idNumberPrefix(value), idNumberLast4(value), true);
}

describe("maskIdNumber", () => {
  it("shows the first character and last four of a long number", () => {
    expect(maskOf("S1234567D")).toBe("S••••567D");
  });

  it("normalizes before masking", () => {
    expect(maskOf("s 123-4567 d")).toBe("S••••567D");
  });

  it("shows only the bare mask for a number of 8 characters or fewer", () => {
    expect(maskOf("K3827109")).toBe("••••");
    expect(maskOf("ABCDE")).toBe("••••");
    expect(maskOf("ab")).toBe("••••");
  });

  it("returns null when no ID number is recorded", () => {
    expect(maskIdNumber(null, null, false)).toBeNull();
  });
});
