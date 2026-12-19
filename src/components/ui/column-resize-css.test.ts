import { describe, expect, it } from "vitest";
import { columnResizeCss } from "./column-resize-css";

const WIDE = "@media (min-width:768px) and (min-height:561px),(min-width:901px)";

describe("columnResizeCss", () => {
  it("is empty for no widths and for an empty map", () => {
    expect(columnResizeCss("box1", null)).toBe("");
    expect(columnResizeCss("box1", {})).toBe("");
  });

  it("writes one block inside the WIDE query, fixing the layout", () => {
    const css = columnResizeCss("box1", { title: 40.5, status: 9.5 });
    expect(css.split(WIDE).length - 1).toBe(1);
    expect(css.startsWith(WIDE + "{")).toBe(true);
    expect(css).toContain("table-layout:fixed!important");
  });

  it("sets the col and the th of each key to its percent", () => {
    const css = columnResizeCss("box1", { title: 40.5, status: 9.5 });
    expect(css).toContain('[data-box="box1"]>table>colgroup>col[data-col="title"]');
    expect(css).toContain('[data-box="box1"]>table>thead>tr>[data-col="title"]{width:40.500%!important;--col-w:40.500%!important}');
    expect(css).toContain('[data-box="box1"]>table>colgroup>col[data-col="status"]');
    expect(css).toContain('[data-box="box1"]>table>thead>tr>[data-col="status"]{width:9.500%!important;--col-w:9.500%!important}');
  });

  it("drops keys that are not plain identifiers", () => {
    const css = columnResizeCss("box1", { 'a"b': 10, "a b": 10 });
    expect(css).toBe("");
  });

  it("strips quotes and backslashes from the box id", () => {
    const css = columnResizeCss('bo"x\\1', { title: 10 });
    expect(css).toContain('[data-box="box1"]');
  });

  it("uses child combinators only", () => {
    const css = columnResizeCss("box1", { title: 10 });
    expect(css).not.toMatch(/table\s+(thead|tbody|colgroup)/);
    expect(css).toMatch(/table>thead>tr>/);
  });
});
