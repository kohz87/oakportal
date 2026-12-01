import { describe, expect, it } from "vitest";
import { signInProblems } from "./sign-in-problems";

describe("signInProblems", () => {
  it("names each blank field", () => {
    expect(signInProblems("", "")).toEqual({ email: "Enter your email address.", password: "Enter your password." });
    expect(signInProblems("  ", "secret")).toEqual({ email: "Enter your email address." });
    expect(signInProblems("a@b.sg", "")).toEqual({ password: "Enter your password." });
  });
  it("finds nothing when both are filled in", () => {
    expect(signInProblems("a@b.sg", "secret")).toEqual({});
  });
});
