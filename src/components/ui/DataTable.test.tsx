import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DataTable } from "./DataTable";
import type { DataColumn } from "./data-table-types";

interface Row {
  select: string;
  name: string;
  amount: number;
}
const rows: Row[] = [
  { select: "", name: "Zeta", amount: 300 },
  { select: "", name: "abzon", amount: 100 },
  { select: "", name: "AI Labs", amount: 200 },
];
const columns: DataColumn<Row>[] = [
  { key: "select", label: "Select", render: () => <input type="checkbox" /> },
  { key: "name", label: "Name" },
  { key: "amount", label: "Amount", numeric: true },
];

const cellsOf = (html: string) => [...html.matchAll(/<td[^>]*data-l="Name"[^>]*>(?:<a[^>]*>)?([^<]*)/g)].map((match) => match[1]);

describe("DataTable", () => {
  it("sorts the rows it is given without regard to capitals and marks the active header", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows} sort={{ current: { key: "name", dir: "asc" }, baseHref: "/x" }} />);
    expect(cellsOf(html)).toEqual(["abzon", "AI Labs", "Zeta"]);
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('href="/x?sort=name&amp;dir=desc"');
    expect(html).toContain('href="/x?sort=amount"');
    // the tick-box column never sorts
    expect(html).not.toContain("sort=select");
  });
  it("leaves rows alone when the page already sorted them", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows} sort={{ current: { key: "name", dir: "asc" }, baseHref: "/x", presorted: true }} />);
    expect(cellsOf(html)).toEqual(["Zeta", "abzon", "AI Labs"]);
  });
  it("sorts numbers by value, descending", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows} sort={{ current: { key: "amount", dir: "desc" }, baseHref: "/x" }} />);
    expect(cellsOf(html)).toEqual(["Zeta", "AI Labs", "abzon"]);
  });
  it("draws plain headers without a sort", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows} />);
    expect(html).not.toContain("th-sort");
  });
  it("shows a totals row under the amount column and none for an empty table", () => {
    const withTotals = renderToStaticMarkup(<DataTable columns={columns} rows={rows} totals={{ amount: "S$6.00" }} totalsLabel="Total" />);
    expect(withTotals).toContain("<tfoot>");
    expect(withTotals).toContain("S$6.00");
    expect(withTotals).toContain("<b>Total</b>");
    expect(renderToStaticMarkup(<DataTable columns={columns} rows={[]} totals={{ amount: "S$0.00" }} />)).not.toContain("<tfoot>");
  });
  it("puts the whole-row link on the first cell that is not the tick box", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows.slice(0, 1)} rowHref={() => "/open"} />);
    expect(html).toMatch(/data-l="Name"[^>]*><a class="row-link" href="\/open">Zeta/);
    expect(html).not.toMatch(/data-l="Select"[^>]*><a/);
  });
  it("keeps a table with too many columns a table in a sideways-scrolling box instead of cards", () => {
    const many: DataColumn<Record<string, string>>[] = Array.from({ length: 14 }, (_, i) => ({ key: "k" + i, label: "C" + i }));
    const html = renderToStaticMarkup(<DataTable columns={many} rows={[{ k0: "a" }]} columnWidths={{}} />);
    expect(html).toContain('class="t-scroll"');
    expect(html).toContain("--t-need");
    expect(html).not.toContain("cards-");
    const fits = renderToStaticMarkup(<DataTable columns={columns.slice(1)} rows={rows} columnWidths={{ name: 10, amount: "6rem" }} />);
    expect(fits).not.toContain("t-scroll");
  });
  it("gives a cut-off cell its full text as the hover title", () => {
    const html = renderToStaticMarkup(<DataTable columns={[columns[1]!]} rows={rows.slice(0, 1)} columnWidths={{ name: 1 }} />);
    expect(html).toContain('title="Zeta"');
  });
});
