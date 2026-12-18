import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DataTable } from "./DataTable";
import type { DataColumn } from "./data-table-types";
import type { ScrollBoxProps } from "./ScrollBox";

const seen = vi.hoisted(() => [] as ScrollBoxProps[]);
vi.mock("./ScrollBox", () => ({
  ScrollBox: (props: ScrollBoxProps) => {
    seen.push(props);
    return props.children;
  },
}));

const columns: DataColumn<{ name: string; owner?: string }>[] = [
  { key: "name", label: "Name" },
  { key: "owner", label: "Owner" },
];

// An empty list's headings can be wider than its card (the e-signing list at 768px), so it still hides columns; only the note goes.
describe("what DataTable tells its box", () => {
  it("still gives the box every column to fit, and asks for no note", () => {
    renderToStaticMarkup(<DataTable columns={columns} rows={[]} />);
    expect(seen.at(-1)?.columns.map((column) => column.key)).toEqual(["name", "owner"]);
    expect(seen.at(-1)?.quiet).toBe(true);
    renderToStaticMarkup(<DataTable columns={columns} rows={[{ name: "ZZ UX TEST" }]} />);
    expect(seen.at(-1)?.quiet).toBe(false);
  });
  it("says when the cells wrap, so the box measures instead of estimating", () => {
    renderToStaticMarkup(<DataTable columns={columns} rows={[]} />);
    expect(seen.at(-1)?.wrapping).toBe(true);
    renderToStaticMarkup(<DataTable columns={columns} rows={[]} columnWidths={{ name: 1 }} />);
    expect(seen.at(-1)?.wrapping).toBe(false);
  });
});
