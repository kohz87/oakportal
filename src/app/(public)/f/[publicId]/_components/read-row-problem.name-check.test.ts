import { describe, expect, it } from "vitest";
import type { PubControl, PubRow } from "./pub-row-types";
import { CHECK_NAME_TEXT, readRowProblem, REQUIRED_TEXT } from "./read-row-problem";

// A company name row as the page draws it: the box, and (once the page has loaded) the hidden "seen" mark.
function row(typed: string, seen: string | null, need = true): PubRow {
  const controls = [
    { name: "answer:company", type: "text", value: typed, disabled: false },
    ...(seen === null ? [] : [{ name: "name-check-seen:company", type: "hidden", value: seen, disabled: false }]),
  ] as unknown as PubControl[];
  const attributes: Record<string, string | undefined> = { "data-pub-row": "company", "data-pub-type": "COMPANY_NAME_CHECK", "data-pub-need": need ? "1" : undefined };
  return {
    getAttribute: (name) => attributes[name] ?? null,
    setAttribute: () => {},
    removeAttribute: () => {},
    closest: () => null,
    querySelectorAll: () => controls,
    querySelector: () => null,
  };
}

describe("readRowProblem on a company name question", () => {
  it("asks for the check while the name typed has not been checked", () => {
    expect(readRowProblem(row("ZZ UX TEST", ""))).toBe(CHECK_NAME_TEXT);
    expect(readRowProblem(row("ZZ UX TEST", "", false))).toBe(CHECK_NAME_TEXT);
  });

  it("asks again when the name has changed, and not when only its spacing has", () => {
    expect(readRowProblem(row("ZZ UX TEST TWO", "ZZ UX TEST"))).toBe(CHECK_NAME_TEXT);
    expect(readRowProblem(row("  ZZ  UX TEST ", "ZZ UX TEST"))).toBeNull();
  });

  it("asks nothing with no mark (no script, advisory, staff preview), for a blank or one-letter name", () => {
    expect(readRowProblem(row("ZZ UX TEST", null))).toBeNull();
    expect(readRowProblem(row("Z", ""))).toBeNull();
    expect(readRowProblem(row("", "", false))).toBeNull();
    expect(readRowProblem(row("", ""))).toBe(REQUIRED_TEXT);
  });
});
