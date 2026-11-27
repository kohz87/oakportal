import { describe, expect, it } from "vitest";
import { acraSearchSchema } from "./schemas";

describe("acraSearchSchema", () => {
  it("accepts an empty query so the list shows straight away", () => {
    expect(acraSearchSchema.parse({ query: "  " }).query).toBe("");
  });
  it("accepts two or more characters", () => {
    expect(acraSearchSchema.parse({ query: " Kopi " }).query).toBe("Kopi");
  });
  it("rejects a single character and a very long query", () => {
    expect(acraSearchSchema.safeParse({ query: "K" }).success).toBe(false);
    expect(acraSearchSchema.safeParse({ query: "x".repeat(101) }).success).toBe(false);
  });
});
