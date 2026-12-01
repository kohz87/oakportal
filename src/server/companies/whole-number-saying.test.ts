import { describe, expect, it } from "vitest";
import { paidUpCapitalSchema, createCompanySchema } from "./schemas";

const base = { numberOfShares: "1000", totalValueCents: "100000", currency: "SGD" };

describe("paid-up capital goes together with issued shares", () => {
  it("accepts both filled in", () => {
    expect(paidUpCapitalSchema.safeParse(base).success).toBe(true);
  });
  it("says what is missing when the issued shares are blank", () => {
    const result = paidUpCapitalSchema.safeParse({ ...base, numberOfShares: "" });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.message)).toEqual(["Enter the issued shares. They go together with the paid-up capital."]);
  });
  it("says what is missing when the amount is blank", () => {
    const result = paidUpCapitalSchema.safeParse({ ...base, totalValueCents: "" });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.message)).toEqual(["Enter the paid-up capital. It goes together with the issued shares."]);
  });
  it("still says a typed non-number is not a whole number", () => {
    const result = paidUpCapitalSchema.safeParse({ ...base, numberOfShares: "12x" });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.message)).toEqual(["Enter a whole number."]);
  });
});

describe("UEN message", () => {
  const input = { name: "Example", entityType: "PRIVATE_LIMITED", status: "LIVE" };
  it("describes the format that is accepted", () => {
    const result = createCompanySchema.safeParse({ ...input, uen: "abc" });
    const message = result.success ? "" : (result.error.issues.find((issue) => issue.path[0] === "uen")?.message ?? "");
    expect(message).toContain("8 to 10 letters and numbers");
    expect(message).toContain("202512345A");
  });
  it("accepts a 10-character UEN in lower case", () => {
    expect(createCompanySchema.safeParse({ ...input, uen: "202512345a" }).success).toBe(true);
  });
  it("says what an amount looks like when the paid-up capital is not a number", () => {
    const result = paidUpCapitalSchema.safeParse({ ...base, totalValueCents: "abc" });
    expect(result.success ? [] : result.error.issues.map((issue) => issue.message)).toEqual(["Enter an amount in dollars, like 100000.00 (two decimals at most)."]);
  });
});
