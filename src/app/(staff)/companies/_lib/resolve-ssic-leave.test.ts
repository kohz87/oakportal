import { describe, expect, it } from "vitest";
import { resolveSsicLeave } from "./resolve-ssic-leave";

const LIST = [{ code: "62011", description: "ZZ UX TEST Software development" }];

describe("resolveSsicLeave", () => {
  it("keeps a typed 5-digit code and picks the listed option with that exact code", () => {
    expect(resolveSsicLeave("62011", "47111", LIST)).toEqual({ value: "62011", option: LIST[0] });
  });

  it("keeps a 5-digit code that is not listed, with no option", () => {
    expect(resolveSsicLeave(" 12345 ", "62011", LIST)).toEqual({ value: "12345", option: null });
  });

  it("puts back the kept code for a partial code or letters, so Enter on '620' never submits a partial code", () => {
    expect(resolveSsicLeave("620", "62011", LIST)).toEqual({ value: "62011", option: null });
    expect(resolveSsicLeave("abc", "62011", LIST)).toEqual({ value: "62011", option: null });
  });

  it("clears a blank box", () => {
    expect(resolveSsicLeave("  ", "62011", LIST)).toEqual({ value: "", option: null });
  });
});
