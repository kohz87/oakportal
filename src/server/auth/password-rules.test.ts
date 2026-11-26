import { describe, expect, it } from "vitest";
import { failedPasswordRules } from "./password-rules";

describe("failedPasswordRules", () => {
  it("accepts a password with length, number, upper and lower case", () => {
    expect(failedPasswordRules("Correct-Horse-42")).toEqual([]);
  });

  it("requires at least 12 characters", () => {
    expect(failedPasswordRules("Abcdefghij1").map((r) => r.id)).toEqual(["length"]);
    expect(failedPasswordRules("Abcdefghijk1").map((r) => r.id)).toEqual([]);
  });

  it("reports every failing rule in display order", () => {
    expect(failedPasswordRules("short").map((r) => r.id)).toEqual(["length", "number", "upper"]);
    expect(failedPasswordRules("ALLUPPERCASE123").map((r) => r.id)).toEqual(["lower"]);
  });

  it("requires a number", () => {
    expect(failedPasswordRules("NoDigitsHere-ok").map((r) => r.id)).toEqual(["number"]);
  });

  it("rejects passwords over 72 bytes", () => {
    expect(failedPasswordRules("Aa1" + "x".repeat(80)).map((r) => r.id)).toEqual(["max"]);
  });
});
