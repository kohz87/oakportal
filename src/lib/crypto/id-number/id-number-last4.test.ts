import { describe, expect, it } from "vitest";
import { idNumberLast4 } from "./id-number-last4";

describe("idNumberLast4", () => {
  it("returns the last four characters of the normalized number", () => {
    expect(idNumberLast4("s 1234567-d")).toBe("567D");
  });

  it("ignores separators when counting", () => {
    expect(idNumberLast4(" s-1234 ")).toBe("1234");
  });

  it("returns the whole value when it is shorter than four characters", () => {
    expect(idNumberLast4("ab")).toBe("AB");
  });
});
