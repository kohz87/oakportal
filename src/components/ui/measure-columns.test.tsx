import { afterEach, describe, expect, it, vi } from "vitest";
import { measureColumns } from "./measure-columns";

describe("measureColumns", () => {
  // Header cells and a table as plain objects: the node test environment has no DOM, so the layout reads are stubbed.
  interface FakeCell {
    dataset: { col?: string };
    classList: { contains(name: string): boolean };
    textContent: string;
    style: { display?: string; minWidth?: string };
    getBoundingClientRect(): { width: number };
  }

  function cell(col: string | undefined, label: string, px: number, options: { cls?: string; minWidth?: string; display?: string } = {}): FakeCell {
    return {
      dataset: col === undefined ? {} : { col },
      classList: { contains: (name: string) => (options.cls ?? "").split(" ").includes(name) },
      textContent: label,
      style: { display: options.display, minWidth: options.minWidth },
      getBoundingClientRect: () => ({ width: px }),
    };
  }

  function fakeTable(cells: FakeCell[], width: number): HTMLTableElement {
    return {
      getBoundingClientRect: () => ({ width }),
      tHead: { rows: [{ cells }] },
    } as unknown as HTMLTableElement;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // The computed style of a fake cell: its own inline display and min-width, or the browser defaults.
  function stubComputedStyle() {
    vi.stubGlobal("getComputedStyle", (el: { style: { display?: string; minWidth?: string } }) => ({
      display: el.style.display ?? "table-cell",
      minWidth: el.style.minWidth ?? "0px",
    }));
  }

  it("reads each drawn column as a percent and leaves out the tick box, the actions and a blank label", () => {
    stubComputedStyle();
    const table = fakeTable(
      [cell("select", "", 50), cell("title", "Title", 400), cell("status", "Status", 300), cell("act", "Open", 250, { cls: "act" }), cell("blank", "", 0)],
      1000,
    );
    const measured = measureColumns(table);
    expect(measured.widths).toEqual({ select: 5, title: 40, status: 30, act: 25, blank: 0 });
    expect(measured.order).toEqual(["title", "status"]);
    expect(measured.totalPx).toBe(1000);
  });

  it("leaves out a column keyed action or actions, as DataTable's keep rule does, though it has a label", () => {
    stubComputedStyle();
    const measured = measureColumns(fakeTable([cell("title", "Title", 600), cell("action", "Action", 200), cell("actions", "Actions", 200)], 1000));
    expect(measured.order).toEqual(["title"]);
    expect(measured.widths).toEqual({ title: 60, action: 20, actions: 20 });
  });

  it("leaves out a hidden header cell", () => {
    stubComputedStyle();
    const measured = measureColumns(fakeTable([cell("title", "Title", 500), cell("status", "Status", 0, { display: "none" }), cell("ref", "Ref", 500)], 1000));
    expect(measured.widths).toEqual({ title: 50, ref: 50 });
    expect(measured.order).toEqual(["title", "ref"]);
  });

  it("uses 64px, or the cell's own min-width when that is larger, as the minimum", () => {
    stubComputedStyle();
    const measured = measureColumns(
      fakeTable([cell("title", "Title", 500, { minWidth: "112px" }), cell("status", "Status", 500)], 1000),
    );
    expect(measured.mins).toEqual({ title: 11.2, status: 6.4 });
  });

  it("ignores a cell with no data-col", () => {
    stubComputedStyle();
    const measured = measureColumns(fakeTable([cell(undefined, "Loose", 300), cell("title", "Title", 700)], 1000));
    expect(measured.widths).toEqual({ title: 70 });
    expect(measured.order).toEqual(["title"]);
  });

  it("gives empty maps and no division for a table with no width", () => {
    stubComputedStyle();
    expect(measureColumns(fakeTable([cell("title", "Title", 0)], 0))).toEqual({ widths: {}, order: [], mins: {}, totalPx: 0 });
  });
});
