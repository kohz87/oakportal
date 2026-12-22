import { describe, expect, it } from "vitest";
import { isNameCheckCurrent } from "./is-name-check-current";
import type { NameCheckResultValue } from "./name-check-types";

const result: NameCheckResultValue = { name: "ZZUXTEST PTE LTD", available: true, assessment: "AVAILABLE", checkedAt: "x", dataAsOf: null, records: [], reasonCodes: [] };

describe("isNameCheckCurrent", () => {
  it("is current for the same name, with spaces at the ends or doubled inside", () => {
    expect(isNameCheckCurrent(result, "ZZUXTEST PTE LTD")).toBe(true);
    expect(isNameCheckCurrent(result, "  ZZUXTEST   PTE LTD ")).toBe(true);
  });

  it("is not current once the name changes, even by one letter", () => {
    expect(isNameCheckCurrent(result, "ZZUXTEST PTE LTDX")).toBe(false);
    expect(isNameCheckCurrent(result, "")).toBe(false);
  });

  it("is current when the stored name keeps a double space, as a pasted name does", () => {
    const pasted = { ...result, name: "ZZ  UX TEST" };
    expect(isNameCheckCurrent(pasted, "ZZ  UX TEST")).toBe(true);
    expect(isNameCheckCurrent(pasted, " ZZ UX TEST ")).toBe(true);
  });
});
