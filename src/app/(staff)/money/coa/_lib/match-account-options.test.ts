import { describe, expect, it } from "vitest";
import { matchAccountOptions } from "./match-account-options";

const options = [
  { value: "1", label: "1120 · Bank accounts · all companies" },
  { value: "2", label: "1120 · Savings pot · Kopi Lane" },
  { value: "3", label: "4000 · Fees earned · all companies" },
];

describe("matchAccountOptions", () => {
  it("needs every typed word to be in the label", () => {
    expect(matchAccountOptions(options, "1120 bank").map((o) => o.value)).toEqual(["1"]);
    expect(matchAccountOptions(options, "1120").map((o) => o.value)).toEqual(["1", "2"]);
  });
  it("lists the first choices for blank text and respects the limit", () => {
    expect(matchAccountOptions(options, "  ", 2).map((o) => o.value)).toEqual(["1", "2"]);
  });
});
