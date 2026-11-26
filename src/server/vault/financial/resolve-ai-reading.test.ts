import { describe, expect, it } from "vitest";
import { resolveAiReading } from "./resolve-ai-reading";

describe("resolveAiReading", () => {
  it("reads on automatic only for accounts payable and receivable", () => {
    expect(resolveAiReading("AUTO", "ACCOUNTS_PAYABLE")).toBe(true);
    expect(resolveAiReading("AUTO", "ACCOUNTS_RECEIVABLE")).toBe(true);
    for (const category of ["TREASURY", "CONTRACTS", "CORPORATE_SECRETARIAL", "PAYROLL", "OTHER", null, undefined]) {
      expect(resolveAiReading("AUTO", category)).toBe(false);
    }
  });

  it("follows an explicit choice in every category", () => {
    expect(resolveAiReading("AI", "CONTRACTS")).toBe(true);
    expect(resolveAiReading("NONE", "ACCOUNTS_PAYABLE")).toBe(false);
  });
});
