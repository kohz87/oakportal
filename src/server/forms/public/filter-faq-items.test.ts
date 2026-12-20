import { describe, expect, it } from "vitest";
import { filterFaqItems } from "./filter-faq-items";

const items = [
  { id: "a", text: "How do I pay the fee?" },
  { id: "b", text: "Where is the office (Level 2)?" },
  { id: "c", text: "Can I pay by card" },
];

describe("filterFaqItems", () => {
  it("shows every question and opens none for an empty search", () => {
    expect(filterFaqItems(items, "")).toEqual({ visible: ["a", "b", "c"], open: [] });
  });

  it("treats a whitespace-only search as empty", () => {
    expect(filterFaqItems(items, "   ")).toEqual({ visible: ["a", "b", "c"], open: [] });
  });

  it("matches case-insensitively", () => {
    expect(filterFaqItems(items, "PAY").visible).toEqual(["a", "c"]);
  });

  it("returns nothing when no question matches", () => {
    expect(filterFaqItems(items, "zebra")).toEqual({ visible: [], open: [] });
  });

  it("matches regex characters literally", () => {
    expect(filterFaqItems(items, ".*(")).toEqual({ visible: [], open: [] });
    expect(filterFaqItems(items, "(Level 2)").visible).toEqual(["b"]);
  });

  it("keeps the order of the questions", () => {
    expect(filterFaqItems(items, "pay").visible).toEqual(["a", "c"]);
  });
});
