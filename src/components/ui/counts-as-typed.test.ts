import { describe, expect, it } from "vitest";
import { countsAsTyped } from "./counts-as-typed";

const PANEL = { name: "panel" };
const OTHER = { name: "dialog inside the panel" };

// A stand-in for a field: closest() answers for the selectors the check asks about.
const field = (inside: { form: boolean; skipped: boolean; dialog?: unknown }) => ({
  closest: (selector: string) => (selector === "form" ? (inside.form ? {} : null) : selector === "[role=dialog]" ? (inside.dialog ?? null) : inside.skipped ? {} : null),
});

describe("countsAsTyped", () => {
  it("counts a change to a field inside a form", () => {
    expect(countsAsTyped(field({ form: true, skipped: false }))).toBe(true);
  });
  it("does not count a field outside a form, such as a search box in a menu", () => {
    expect(countsAsTyped(field({ form: false, skipped: false }))).toBe(false);
  });
  it("does not count a field marked data-no-discard", () => {
    expect(countsAsTyped(field({ form: true, skipped: true }))).toBe(false);
  });
  it("does not count nothing", () => {
    expect(countsAsTyped(null)).toBe(false);
  });
  it("counts a field that belongs to the panel but not one in a dialog opened inside it", () => {
    expect(countsAsTyped(field({ form: true, skipped: false, dialog: PANEL }), PANEL)).toBe(true);
    expect(countsAsTyped(field({ form: true, skipped: false, dialog: OTHER }), PANEL)).toBe(false);
  });
});
