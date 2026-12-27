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

const cellsOf = (html: string) => [...html.matchAll(/<td[^>]*data-l="Name"[^>]*>(?:<(?:a|span|div)[^>]*>)*([^<]*)/g)].map((match) => match[1]);

describe("DataTable", () => {
  it("keeps data-col on every header cell, and a table id changes none of the table's markup (stripes are CSS only)", () => {
    const plain = renderToStaticMarkup(<DataTable columns={columns} rows={rows} />);
    const saved = renderToStaticMarkup(<DataTable tableId="zz-ux-test" columns={columns} rows={rows} />);
    expect(saved).toBe(plain);
    expect(plain).toContain('data-col="name"');
    expect(plain).toContain('data-col="amount"');
    expect(plain).not.toMatch(/<tr class="[^"]*(stripe|odd|even)/);
  });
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
    expect(html).toMatch(/data-l="Name"[^>]*><div class="cell-wrap"><a class="row-link" href="\/open">Zeta/);
    expect(html).not.toMatch(/data-l="Select"[^>]*>(<div class="cell-wrap">)?<a/);
  });
  it("puts the whole-row link on the linkKey column when one is given", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows.slice(0, 1)} rowHref={() => "/open"} linkKey="amount" />);
    expect(html).toMatch(/data-l="Amount"[^>]*><div class="cell-wrap"><a class="row-link" href="\/open">300/);
    expect(html.match(/row-link/g)).toHaveLength(1);
  });
  it("puts only the row's tick box in a tap-size label", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows.slice(0, 1)} />);
    expect(html).toMatch(/data-l="Select"[^>]*><div class="cell-wrap"><label class="tick-hit"><input type="checkbox"/);
    expect(html.match(/tick-hit/g)).toHaveLength(1);
  });
  it("puts every table in a scroll box that hides columns to fit, however few columns it has", () => {
    const many: DataColumn<Record<string, string>>[] = Array.from({ length: 14 }, (_, i) => ({ key: "k" + i, label: "C" + i }));
    const html = renderToStaticMarkup(<DataTable columns={many} rows={[{ k0: "a" }]} columnWidths={{}} />);
    expect(html).toContain('class="t-scroll"');
    expect(html).toContain("--t-need:1680px");
    expect(html).not.toContain("cards-");
    const small = renderToStaticMarkup(<DataTable columns={columns.slice(1)} rows={rows} />);
    expect(small).toContain('class="t-scroll"');
  });
  it("names the column on every cell and col, so a column can be hidden", () => {
    const html = renderToStaticMarkup(<DataTable columns={columns} rows={rows.slice(0, 1)} columnWidths={{ name: 1, amount: "6rem" }} totals={{ amount: "1" }} />);
    // col, th, body td and totals td of each of the three columns
    for (const key of ["select", "name", "amount"]) expect(html.split(`data-col="${key}"`).length - 1, key).toBe(4);
  });
  it("cuts a very long name in a table without set widths, so it cannot push the buttons off the card", () => {
    const long = "W".repeat(200);
    const html = renderToStaticMarkup(<DataTable columns={[columns[1]!]} rows={[{ select: "", name: long, amount: 1 }]} rowActions={() => <a href="/edit">Edit</a>} />);
    expect(html).toContain('<span class="cell-clip">' + long + "</span>");
    expect(html).toContain('data-full="' + long + '"');
    // Regression: nothing stood over the buttons of the templates and sections lists.
    expect(html).toContain('<th class="num act fx">Action</th>');
    expect(html).toContain('<td class="num act fx"><a href="/edit">Edit</a></td>');
  });
  it("gives long text in a table with set widths its hover title from the start, and leaves short text to TruncationTitles", () => {
    const long = "Corporate Secretarial Services Annual";
    const html = renderToStaticMarkup(<DataTable columns={[columns[1]!]} rows={[{ select: "", name: long, amount: 1 }, { select: "", name: "Zeta", amount: 2 }]} columnWidths={{ name: 1 }} />);
    expect(html).toContain('title="' + long + '"');
    expect(html).not.toContain('title="Zeta"');
  });
  it("does not count the second line when deciding that a cell needs a hover title from the start", () => {
    const col: DataColumn<{ name: string; uen: string }> = { key: "name", label: "Name", sub: (row) => row.uen };
    const html = renderToStaticMarkup(<DataTable columns={[col]} rows={[{ name: "Zeta", uen: "201511132Z, a long second line of text" }]} columnWidths={{ name: 1 }} />);
    expect(html).not.toMatch(/<td[^>]* title=/);
  });
  it("keeps a cell's full text for the hover title, which TruncationTitles sets only when the text is actually cut", () => {
    const html = renderToStaticMarkup(<DataTable columns={[columns[1]!]} rows={rows.slice(0, 1)} columnWidths={{ name: 1 }} />);
    expect(html).toContain('data-full="Zeta"');
    expect(html).not.toContain('title="Zeta"');
  });

  it("marks only real rows with data-row-id, not the empty-state row", () => {
    const keyed = (data: Row[]) => renderToStaticMarkup(<DataTable columns={columns} rows={data} rowKey={(row) => row.name} emptyText="Nothing here" />);
    expect(keyed(rows)).toContain("data-row-id=");
    expect(keyed([])).not.toContain("data-row-id=");
  });
});
