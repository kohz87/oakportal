import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { splitFormPages } from "./split-form-pages";

const q = (key: string): PublicFormField => ({ key, type: "SHORT_TEXT", label: key }) as unknown as PublicFormField;
const brk = (label: string | null, inputType: string | null = null): PublicFormField => ({ key: "pb-" + label, type: "PAGE_BREAK", label, inputType }) as unknown as PublicFormField;

describe("splitFormPages", () => {
  it("is one untitled page when there are no page breaks", () => {
    const pages = splitFormPages([q("a"), q("b")]);
    expect(pages).toHaveLength(1);
    expect(pages[0]?.title).toBeNull();
    expect(pages[0]?.fields.map((f) => f.key)).toEqual(["a", "b"]);
  });
  it("starts a new page at each break and uses the break's own title", () => {
    const pages = splitFormPages([q("a"), brk("Your company"), q("b"), q("c"), brk("Page break"), q("d")]);
    expect(pages.map((p) => p.fields.map((f) => f.key))).toEqual([["a"], ["b", "c"], ["d"]]);
    expect(pages.map((p) => p.title)).toEqual([null, "Your company", null]);
  });
  it("drops empty pages and the break itself", () => {
    const pages = splitFormPages([brk("Intro"), brk("Details"), q("a")]);
    expect(pages).toHaveLength(1);
    expect(pages[0]?.fields.every((f) => f.type !== "PAGE_BREAK")).toBe(true);
  });
  it("does not treat repeat-group markers as pages, headings or questions", () => {
    const pages = splitFormPages([q("a"), brk("People", "repeat_start"), q("b"), brk("End people", "repeat_end"), q("c")]);
    expect(pages.map((p) => p.fields.map((f) => f.key))).toEqual([["a", "b", "c"]]);
    expect(pages[0]?.title).toBeNull();
  });
  it("takes no heading from a marker beside a real break", () => {
    const pages = splitFormPages([q("a"), brk(null), brk("People", "repeat_start"), q("b"), brk("End people", "repeat_end"), q("c")]);
    expect(pages.map((p) => p.title)).toEqual([null, null]);
    expect(pages.map((p) => p.fields.map((f) => f.key))).toEqual([["a"], ["b", "c"]]);
  });
});
