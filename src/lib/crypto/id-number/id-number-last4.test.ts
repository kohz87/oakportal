import { describe, expect, it } from "vitest";
import { idNumberLast4 } from "./id-number-last4";

describe("idNumberLast4", () => {
  it("returns the last four characters of a normalized number of 9 or more characters", () => {
    expect(idNumberLast4("s 1234567-d")).toBe("567D");
  });

  it("counts characters after removing separators", () => {
    expect(idNumberLast4(" s-1234567 d ")).toBe("567D");
  });

  it("returns null for 8 characters or fewer", () => {
    expect(idNumberLast4("K3827109")).toBeNull();
    expect(idNumberLast4("ab")).toBeNull();
    expect(idNumberLast4(" s-1234 ")).toBeNull();
  });
});
