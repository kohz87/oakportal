import { expect, it } from "vitest";
import { companiesShown } from "./companies-shown";

it("only the companies somebody saw a document of, or wrote in, are sent as a page: the others were read for the overview alone", () => {
  const opened = { a: 1, b: 2, c: 3 } as never;
  expect(Object.keys(companiesShown({ wording: {} }, opened, { "a|t1": "x" } as never))).toEqual(["a"]);
  expect(Object.keys(companiesShown({ wording: { c: { t1: {} }, b: {} } } as never, opened, {}))).toEqual(["c"]);
});
