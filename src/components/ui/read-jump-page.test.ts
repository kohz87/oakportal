import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { readJumpPage } from "./read-jump-page";

describe("readJumpPage", () => {
  it("reads a page that exists", () => {
    expect(readJumpPage("6", 9409)).toBe(6);
    expect(readJumpPage("1", 9409)).toBe(1);
    expect(readJumpPage("9409", 9409)).toBe(9409);
  });
  it("drops spaces around the number and commas inside it", () => {
    expect(readJumpPage("  1,234 ", 9409)).toBe(1234);
    expect(readJumpPage("9,409", 9409)).toBe(9409);
  });
  it("refuses zero, a page past the last, and a negative number", () => {
    expect(readJumpPage("0", 9409)).toBeNull();
    expect(readJumpPage("9410", 9409)).toBeNull();
    expect(readJumpPage("-3", 9409)).toBeNull();
  });
  it("refuses empty text, words, decimals and numbers with a space inside", () => {
    expect(readJumpPage("", 9409)).toBeNull();
    expect(readJumpPage("   ", 9409)).toBeNull();
    expect(readJumpPage("page 6", 9409)).toBeNull();
    expect(readJumpPage("6.5", 9409)).toBeNull();
    expect(readJumpPage("1 2", 9409)).toBeNull();
  });
  it("refuses a number too large to be a page, without rounding it", () => {
    expect(readJumpPage("99999999999999999999999999", 9409)).toBeNull();
  });
});

describe("readJumpPage, any text", () => {
  it("gives either a whole page from 1 to the last page, or null", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), fc.integer({ min: 1, max: 20000 }), (text, pageCount) => {
        const page = readJumpPage(text, pageCount);
        if (page === null) return;
        expect(Number.isInteger(page)).toBe(true);
        expect(page).toBeGreaterThanOrEqual(1);
        expect(page).toBeLessThanOrEqual(pageCount);
      }),
    );
  });
  it("reads every page back, with or without the thousands commas", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 20000 }).chain((pageCount) => fc.tuple(fc.constant(pageCount), fc.integer({ min: 1, max: pageCount }))), ([pageCount, page]) => {
        expect(readJumpPage(String(page), pageCount)).toBe(page);
        expect(readJumpPage(page.toLocaleString("en-SG"), pageCount)).toBe(page);
      }),
    );
  });
});
