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
  it("reads the page from 1 and an optional sort", () => {
    expect(acraSearchSchema.parse({ query: "" }).page).toBe(1);
    expect(acraSearchSchema.parse({ query: "", page: 3, sort: { key: "uen", dir: "desc" } }).sort).toEqual({ key: "uen", dir: "desc" });
    expect(acraSearchSchema.safeParse({ query: "", page: 0 }).success).toBe(false);
  });
});
