import { describe, expect, it } from "vitest";
import { filterPaletteItems } from "./palette-items";

const found = (kind: string, count: number) => Array.from({ length: count }, (_, i) => ({ id: kind + "-" + i, label: kind + " " + i, href: "/" + kind + i, hint: kind, detail: "line" }));

describe("filterPaletteItems", () => {
  it("shows every kind that was found, within twelve results, and keeps the second line", () => {
    const items = filterPaletteItems("a", [...found("company", 4), ...found("contact", 4), ...found("generated", 4), ...found("vault", 4), ...found("form", 4)]);
    expect(items.length).toBeLessThanOrEqual(12);
    for (const kind of ["company", "contact", "generated", "vault", "form"]) expect(items.some((item) => item.id.startsWith(kind + "-"))).toBe(true);
    expect(items.find((item) => item.id === "form-0")?.detail).toBe("line");
  });
  it("lists pages first and gives a missing hint a word", () => {
    const items = filterPaletteItems("billing", [{ id: "company-1", label: "Billing Co", href: "/companies/1" }]);
    expect(items[0]?.id.startsWith("page-")).toBe(true);
    expect(items.at(-1)).toMatchObject({ id: "company-1", hint: "Result" });
  });
});
