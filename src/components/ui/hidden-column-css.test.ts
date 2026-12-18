import { describe, expect, it } from "vitest";
import { hiddenColumnCss } from "./hidden-column-css";

const box = (id: string, key: string) => {
  const scope = `.t-scroll[data-box="${id}"]>table`;
  return [
    `${scope}>colgroup>col[data-col="${key}"]`,
    `${scope}>thead>tr>[data-col="${key}"]`,
    `${scope}>tbody>tr>[data-col="${key}"]`,
    `${scope}>tfoot>tr>[data-col="${key}"]`,
  ];
};

describe("hiddenColumnCss", () => {
  it("is empty when no column is hidden", () => {
    expect(hiddenColumnCss("x", [])).toBe("");
  });
  it("hides each named column in the table box from the WIDE width up", () => {
    const selectors = [...box("x", "b"), ...box("x", "c")].join(",");
    expect(hiddenColumnCss("x", ["b", "c"])).toBe(
      `@media (min-width:768px) and (min-height:561px),(min-width:901px){${selectors}{display:none!important}}`,
    );
  });
  it("uses child combinators only, so no selector has a space before the column attribute", () => {
    expect(hiddenColumnCss("x", ["b"])).not.toMatch(/ \[data-col/);
  });
  it("drops any key that is not a plain identifier, so nothing unsafe reaches the style element", () => {
    expect(hiddenColumnCss("x", ['a"]{}'])).toBe("");
  });
  it("strips quotes and backslashes from the box id", () => {
    expect(hiddenColumnCss('x"\\', ["b"])).toContain('data-box="x"]');
  });
  it("shares the whole width among the text columns still shown", () => {
    const columns = [{ key: "a", weight: 30 }, { key: "b", weight: 16 }, { key: "c", weight: 12 }, { key: "date" }];
    const out = hiddenColumnCss("x", ["c"], columns);
    expect(out).toContain('col[data-col="a"]{--col-w:65.217%!important}');
    expect(out).toContain('col[data-col="b"]{--col-w:34.783%!important}');
    expect(out).not.toContain('col[data-col="c"]{--col-w');
    expect(out).not.toContain('col[data-col="date"]');
  });
});
