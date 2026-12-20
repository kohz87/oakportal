import { describe, expect, it } from "vitest";
import type { PublicFormField } from "../public-form-view";
import { planFormPages } from "./plan-form-pages";

function field(key: string, type = "SHORT_TEXT", extra: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false,
    isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra,
  };
}
const NONE = new Set<string>();

describe("planFormPages", () => {
  it("makes one page with no title when there are no breaks", () => {
    const pages = planFormPages([field("a"), field("b")], NONE);
    expect(pages).toHaveLength(1);
    expect(pages[0].key).toBeNull();
    expect(pages[0].title).toBeNull();
    expect(pages[0].fields.map((f) => f.key)).toEqual(["a", "b"]);
  });

  it("splits at each break with the break's label as the title, and keeps the break out of the pages", () => {
    const pages = planFormPages([field("a"), field("p2", "PAGE_BREAK", { label: "About you" }), field("b"), field("p3", "PAGE_BREAK", { label: "Money" }), field("c")], NONE);
    expect(pages.map((p) => p.key)).toEqual([null, "p2", "p3"]);
    expect(pages.map((p) => p.title)).toEqual([null, "About you", "Money"]);
    expect(pages.flatMap((p) => p.fields.map((f) => f.key))).toEqual(["a", "b", "c"]);
  });

  it("gives no title for a blank, builder-default or Next page label", () => {
    for (const label of ["", "Page break", "Next page"]) {
      const pages = planFormPages([field("a"), field("p2", "PAGE_BREAK", { label }), field("b")], NONE);
      expect(pages[1].title).toBeNull();
    }
  });

  it("drops an empty page made by two breaks in a row", () => {
    const pages = planFormPages([field("a"), field("p2", "PAGE_BREAK", { label: "Empty" }), field("p3", "PAGE_BREAK", { label: "Real" }), field("b")], NONE);
    expect(pages.map((p) => p.key)).toEqual([null, "p3"]);
  });

  it("keeps repeat markers in their page and does not start a page at them", () => {
    const pages = planFormPages([field("a"), field("rs", "PAGE_BREAK", { inputType: "repeat_start" }), field("x"), field("re", "PAGE_BREAK", { inputType: "repeat_end" }), field("b")], NONE);
    expect(pages).toHaveLength(1);
    expect(pages[0].fields.map((f) => f.key)).toEqual(["a", "rs", "x", "re", "b"]);
  });

  it("does not split inside a repeating section", () => {
    const pages = planFormPages([field("rs", "PAGE_BREAK", { inputType: "repeat_start" }), field("p", "PAGE_BREAK", { label: "Inside" }), field("re", "PAGE_BREAK", { inputType: "repeat_end" }), field("b")], NONE);
    expect(pages).toHaveLength(1);
  });

  it("does not start a page at a block divider (regression: it used to)", () => {
    const pages = planFormPages([field("a"), field("d", "PAGE_BREAK", { inputType: "block_divider" }), field("b")], NONE);
    expect(pages).toHaveLength(1);
    expect(pages[0].fields.map((f) => f.key)).toEqual(["a", "d", "b"]);
  });

  it("a break whose key is hidden does not split: its questions join the previous page", () => {
    const pages = planFormPages([field("a"), field("p2", "PAGE_BREAK", { label: "Two" }), field("b")], new Set(["p2"]));
    expect(pages).toHaveLength(1);
    expect(pages[0].fields.map((f) => f.key)).toEqual(["a", "b"]);
  });

  it("marks a page visible only when a field is shown, and a page of only hidden or HIDDEN fields invisible", () => {
    const pages = planFormPages(
      [field("a"), field("p2", "PAGE_BREAK", { label: "Two" }), field("b"), field("p3", "PAGE_BREAK", { label: "Three" }), field("c", "HIDDEN"), field("p4", "PAGE_BREAK", { label: "Four" }), field("d")],
      new Set(["b", "d"]),
    );
    // a is shown; b is hidden by its rule; c is a HIDDEN answer; d is hidden by its rule.
    expect(pages.map((p) => p.visible)).toEqual([true, false, false, false]);
  });

  it("a page with one visible info block is visible", () => {
    const pages = planFormPages([field("a"), field("p2", "PAGE_BREAK", { label: "Two" }), field("info", "PARAGRAPH")], new Set(["a"]));
    expect(pages[1].visible).toBe(true);
  });

  it("a single resulting page has no title even after a titled break", () => {
    const pages = planFormPages([field("p1", "PAGE_BREAK", { label: "Start" }), field("a")], NONE);
    expect(pages).toHaveLength(1);
    expect(pages[0].title).toBeNull();
  });
});
