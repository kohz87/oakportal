import { describe, expect, it } from "vitest";
import { headingsWithNothingUnder } from "./headings-with-nothing-under";

const heading = (key: string, level = 2) => ({ key, type: "PARAGRAPH", inputType: `info_heading_${level}`, label: key, options: null }) as never;
const text = (key: string) => ({ key, type: "PARAGRAPH", inputType: "info_text", label: key, options: null }) as never;
const question = (key: string) => ({ key, type: "SHORT_TEXT", inputType: null, label: key, options: null }) as never;
const pageBreak = (key: string, inputType: string | null = null) => ({ key, type: "PAGE_BREAK", inputType, label: null, options: null }) as never;

const answered = new Set<string>();
const isEmpty = (field: { key: string }) => !answered.has(field.key);

describe("headingsWithNothingUnder", () => {
  it("names a heading whose questions are all empty", () => {
    answered.clear();
    const fields = [heading("Please provide details"), question("a"), question("b")];
    expect(headingsWithNothingUnder(fields, isEmpty)).toEqual(new Set(["Please provide details"]));
  });

  it("does not name a heading with an answer under it", () => {
    answered.clear();
    answered.add("b");
    const fields = [heading("Details"), question("a"), question("b")];
    expect(headingsWithNothingUnder(fields, isEmpty).has("Details")).toBe(false);
  });

  it("keeps a heading that never had questions under it", () => {
    answered.clear();
    expect(headingsWithNothingUnder([heading("Only a title")], isEmpty).size).toBe(0);
    expect(headingsWithNothingUnder([heading("Title"), heading("Next")], isEmpty)).toEqual(new Set());
  });

  it("stops at the next heading, so a later answer does not keep an earlier empty heading", () => {
    answered.clear();
    answered.add("c");
    const fields = [heading("First"), question("a"), heading("Second"), question("c")];
    expect(headingsWithNothingUnder(fields, isEmpty)).toEqual(new Set(["First"]));
  });

  it("stops at a page break, so the questions on the next page do not count", () => {
    answered.clear();
    answered.add("b");
    const fields = [heading("Page one"), question("a"), pageBreak("pb"), question("b")];
    expect(headingsWithNothingUnder(fields, isEmpty)).toEqual(new Set(["Page one"]));
  });

  it("passes over a repeat marker and a block divider, which print nothing", () => {
    answered.clear();
    const fields = [heading("Directors"), pageBreak("rs", "repeat_start"), question("a"), pageBreak("re", "repeat_end"), pageBreak("bd", "block_divider")];
    expect(headingsWithNothingUnder(fields, isEmpty)).toEqual(new Set(["Directors"]));
  });

  it("keeps a heading with only unprinted blocks under it, which never had questions", () => {
    const html = { key: "h", type: "HTML", inputType: null, label: null, options: null } as never;
    const hidden = { key: "x", type: "HIDDEN", inputType: null, label: null, options: null } as never;
    expect(headingsWithNothingUnder([heading("Declaration"), text("info"), pageBreak("pb"), question("a")], () => true).has("Declaration")).toBe(false);
    expect(headingsWithNothingUnder([heading("Declaration"), html, hidden], () => true).size).toBe(0);
  });

  it("drops a heading over only unprinted questions and blocks", () => {
    const html = { key: "h", type: "HTML", inputType: null, label: null, options: null } as never;
    expect(headingsWithNothingUnder([heading("Details"), question("a"), html], () => true)).toEqual(new Set(["Details"]));
  });

  it("keeps a heading with a printed block under it", () => {
    const fields = [heading("Notice"), question("a"), text("info")];
    expect(headingsWithNothingUnder(fields, (field) => field.key !== "info").size).toBe(0);
  });

  it("counts a block inside a repeating section, so a heading over an empty one is dropped", () => {
    const fields = [heading("Directors"), pageBreak("rs", "repeat_start"), text("info"), pageBreak("re", "repeat_end")];
    expect(headingsWithNothingUnder(fields, () => true)).toEqual(new Set(["Directors"]));
  });

  it("does not treat a plain text block as a heading", () => {
    answered.clear();
    expect(headingsWithNothingUnder([text("Just text"), question("a")], isEmpty).size).toBe(0);
  });
});

describe("headingsWithNothingUnder and heading levels", () => {
  it("counts what is under a lower heading for the higher one", () => {
    const fields = [heading("Main", 1), question("a"), heading("Sub", 2), question("b")];
    expect(headingsWithNothingUnder(fields, (field) => field.key !== "b").size).toBe(0);
    expect(headingsWithNothingUnder(fields, () => true)).toEqual(new Set(["Main", "Sub"]));
  });
});
