import { describe, expect, it } from "vitest";
import { matchFormSearch } from "./match-form-search";

const form = { title: "Annual Return Declaration", tags: ["kyc", "annual"], description: "Yearly filing" };

describe("matchFormSearch", () => {
  it("matches everything for an empty search", () => {
    expect(matchFormSearch(form, "")).toBe(true);
    expect(matchFormSearch(form, "   ")).toBe(true);
  });
  it("matches the name, tags and description without regard to case", () => {
    expect(matchFormSearch(form, "return")).toBe(true);
    expect(matchFormSearch(form, "KYC")).toBe(true);
    expect(matchFormSearch(form, "yearly")).toBe(true);
  });
  it("does not match other text", () => {
    expect(matchFormSearch(form, "payroll")).toBe(false);
    expect(matchFormSearch({ title: "A", tags: [] }, "b")).toBe(false);
  });
});
