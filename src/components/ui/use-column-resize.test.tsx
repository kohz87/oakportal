import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useColumnResize } from "./use-column-resize";

// The node test environment has no DOM: state and effects are kept in slots (the shared helper), the portal is a plain object,
// and the table is a set of fakes that answer the layout reads. A call of the hook is one render; effects run as they would after mount.
const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const { mockReactHooks } =
    await import("../../../tests/helpers/mock-react-hooks");
  const hooks = mockReactHooks(await original<typeof import("react")>(), slots);
  return { ...hooks, useLayoutEffect: hooks.useEffect };
});
vi.mock("react-dom", () => ({
  createPortal: (element: unknown, target: unknown) => ({ element, target }),
}));

// The hook is called outside a component here on purpose (see above), so it goes by another name.
const resize = useColumnResize;

interface Cell {
  dataset: { col?: string };
  classList: { contains(name: string): boolean };
  textContent: string;
  style: { display?: string; minWidth?: string };
  getBoundingClientRect(): { width: number };
}

const store = new Map<string, string>();
const fakeStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  removeItem: (key: string) => void store.delete(key),
};

let cells: Cell[];
const boxRef = { current: null as unknown };
type Handle = {
  element: ReactElement<{
    label: string;
    onKey(px: number): void;
    onStart(): void;
    onMove(px: number): void;
    onEnd(): void;
    onReset(): void;
  }>;
  target: Cell;
};

describe("useColumnResize", () => {
  beforeEach(() => {
    slots.values.length = 0;
    store.clear();
    cells = makeCells();
    boxRef.current = {
      querySelector: () => ({
        getBoundingClientRect: () => ({ width: 1000 }),
        tHead: { rows: [{ cells }] },
      }),
    };
    vi.stubGlobal("window", { localStorage: fakeStorage });
    vi.stubGlobal("getComputedStyle", (el: Cell) => ({
      display: el.style.display ?? "table-cell",
      minWidth: "0px",
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  const cell = (
    col: string,
    label: string,
    px: number,
    display?: string,
  ): Cell => ({
    dataset: { col },
    classList: { contains: () => false },
    textContent: label,
    style: { display },
    getBoundingClientRect: () => ({ width: px }),
  });
  // select 50, Title 300, Status 250, Owner 250, Actions-like blank 150 (no label, so no handle): 1000px in all.
  const makeCells = (): Cell[] => [
    cell("select", "", 50),
    cell("title", "Title", 300),
    cell("status", "Status", 250),
    cell("owner", "Owner", 250),
    cell("note", "", 150),
  ];
  const draw = (options: { tableId?: string; refresh?: unknown } = {}) => {
    slots.next = 0;
    return resize({ boxRef: boxRef as never, boxId: "box1", ...options });
  };
  const handles = (result: ReturnType<typeof draw>) =>
    result.handles as unknown as Handle[];
  // Pressing a handle changes state: render again to see it, as React would.
  const press = (
    label: string,
    act: (handle: Handle["element"]["props"]) => void,
    options: { tableId?: string } = {},
  ) => {
    draw(options); // the first render after mount finds the header cells
    const handle = handles(draw(options)).find(
      (item) => item.element.props.label === label,
    )!;
    act(handle.element.props);
    return draw(options);
  };
  // The percent a rule gives a column in the CSS.
  const percentOf = (css: string, key: string) =>
    Number(
      new RegExp(`thead>tr>\\[data-col="${key}"\\]\\{width:([\\d.]+)%`).exec(
        css,
      )?.[1],
    );

  it("draws nothing at first, then one handle per labelled resizable column", () => {
    const first = draw();
    expect(first.css).toBe("");
    expect(handles(draw()).map((item) => item.element.props.label)).toEqual([
      "Title",
      "Status",
      "Owner",
    ]);
    expect(handles(draw()).map((item) => item.target.dataset.col)).toEqual([
      "title",
      "status",
      "owner",
    ]);
  });

  it("moves a key press of 16px from the next column into this one, as percents of the table", () => {
    const result = press("Title", (handle) => handle.onKey(16));
    expect(result.css).toContain("table-layout:fixed!important");
    expect(percentOf(result.css, "title")).toBeCloseTo(31.6, 3);
    expect(percentOf(result.css, "status")).toBeCloseTo(23.4, 3);
    expect(percentOf(result.css, "owner")).toBeCloseTo(25, 3);
  });

  it("takes from the left neighbour for the last resizable column", () => {
    const result = press("Owner", (handle) => handle.onKey(16));
    expect(percentOf(result.css, "owner")).toBeCloseTo(26.6, 3);
    expect(percentOf(result.css, "status")).toBeCloseTo(23.4, 3);
  });

  it("stops at the minimum however many times the key is pressed", () => {
    let result = draw();
    for (let i = 0; i < 100; i++)
      result = press("Title", (handle) => handle.onKey(-16));
    expect(percentOf(result.css, "title")).toBeCloseTo(6.4, 3);
    expect(percentOf(result.css, "status")).toBeCloseTo(48.6, 3);
  });

  it("saves a drag once, when it ends, and only under a table id", () => {
    const drag = (tableId?: string) => {
      draw({ tableId });
      const handle = handles(draw({ tableId })).find(
        (item) => item.element.props.label === "Title",
      )!.element.props;
      handle.onStart();
      handle.onMove(25);
      handle.onMove(50);
      expect(store.size).toBe(0);
      handle.onEnd();
    };
    drag();
    expect(store.size).toBe(0);
    slots.values.length = 0;
    drag("esigning-list");
    expect(
      JSON.parse(store.get("oakportal.colwidths.esigning-list")!).title,
    ).toBeCloseTo(35, 3);
  });

  it("goes back to the table's own widths and forgets the saved ones on a reset", () => {
    press("Title", (handle) => handle.onKey(16), { tableId: "esigning-list" });
    expect(store.has("oakportal.colwidths.esigning-list")).toBe(true);
    const result = press("Title", (handle) => handle.onReset(), {
      tableId: "esigning-list",
    });
    expect(result.css).toBe("");
    expect(store.has("oakportal.colwidths.esigning-list")).toBe(false);
  });

  it("applies saved widths after mount, and ignores saved text that is not widths", () => {
    store.set(
      "oakportal.colwidths.esigning-list",
      JSON.stringify({ select: 5, title: 45, status: 20, owner: 25, note: 5 }),
    );
    draw({ tableId: "esigning-list" });
    expect(percentOf(draw({ tableId: "esigning-list" }).css, "title")).toBe(45);
    slots.values.length = 0;
    store.set("oakportal.colwidths.esigning-list", "not json");
    draw({ tableId: "esigning-list" });
    expect(draw({ tableId: "esigning-list" }).css).toBe("");
  });

  it("lets the next visible column be the partner when the neighbour is hidden", () => {
    cells[2] = cell("status", "Status", 0, "none");
    const result = press("Title", (handle) => handle.onKey(16));
    expect(percentOf(result.css, "owner")).toBeCloseTo(23.4, 3);
  });

  it("does not apply saved widths made for other columns, and a press then starts from the drawn columns", () => {
    store.set(
      "oakportal.colwidths.esigning-list",
      JSON.stringify({ title: 50, status: 50 }),
    );
    draw({ tableId: "esigning-list" });
    expect(draw({ tableId: "esigning-list" }).css).toBe("");
    const result = press("Owner", (handle) => handle.onKey(16), {
      tableId: "esigning-list",
    });
    expect(percentOf(result.css, "owner")).toBeCloseTo(26.6, 3);
    expect(percentOf(result.css, "status")).toBeCloseTo(23.4, 3);
  });

  it("drops the widths when a column comes or goes after a resize, instead of squeezing it to nothing", () => {
    press("Title", (handle) => handle.onKey(16));
    expect(draw().css).toContain("table-layout:fixed");
    cells.push(cell("extra", "Extra", 100));
    draw(); // the draw after the change reads the new columns
    expect(draw().css).toBe("");
  });

  it("gives a column its handle when it is shown again after the table was drawn without it", () => {
    cells[2] = cell("status", "Status", 0, "none");
    draw();
    draw();
    expect(handles(draw()).map((item) => item.element.props.label)).toEqual([
      "Title",
      "Owner",
    ]);
    cells[2] = cell("status", "Status", 250);
    draw();
    draw();
    expect(handles(draw()).map((item) => item.element.props.label)).toEqual([
      "Title",
      "Status",
      "Owner",
    ]);
  });

  it("places the handles again when the table was redrawn", () => {
    draw({ refresh: "a" });
    const fresh = makeCells();
    cells = fresh;
    boxRef.current = {
      querySelector: () => ({
        getBoundingClientRect: () => ({ width: 1000 }),
        tHead: { rows: [{ cells: fresh }] },
      }),
    };
    draw({ refresh: "b" });
    expect(
      handles(draw({ refresh: "b" })).every((item) =>
        fresh.includes(item.target),
      ),
    ).toBe(true);
  });
});
