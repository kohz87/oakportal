import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

// Regression: the company audit history had only Newer and Older, with no page count and no way to jump to a page.
const state = vi.hoisted(() => ({ total: 0, asked: [] as number[] }));
vi.mock("../_components/load-company", () => ({
  loadCompany: async () => ({ ok: true, ctx: {}, view: { company: { name: "ZZ UX TEST Co" } } }),
}));
vi.mock("@/server/audit-history/list-company-history", () => ({
  listCompanyHistory: async (_ctx: unknown, input: { page: number; withTotal?: boolean }) => {
    state.asked.push(input.page);
    // As many rows as that page of the history holds.
    return { rows: Array.from({ length: Math.max(0, Math.min(50, state.total - (input.page - 1) * 50)) }), total: input.withTotal ? state.total : null };
  },
}));
vi.mock("../_components/AuditRowsTable", () => ({ AuditRowsTable: (p: { rows: unknown[] }) => <p>rows:{p.rows.length}</p> }));

async function render(search: Record<string, string>) {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "c1" }), searchParams: Promise.resolve(search) }));
}

beforeEach(() => {
  state.total = 120;
  state.asked = [];
});

describe("company audit history, pages", () => {
  it("shows the count and the jump, and its links keep the kind and the order", async () => {
    const html = await render({ kind: "docs", sort: "who", dir: "desc", page: "2" });
    expect(html).toContain("51-100 of 120 history entries");
    expect(html).toContain("Go to page");
    expect(html).toContain('href="/companies/c1/audit?kind=docs&amp;sort=who&amp;dir=desc&amp;page=3"');
  });
  it("stops at page 1,000, the last page the history can read, and marks the total as cut", async () => {
    state.total = 60000;
    const html = await render({});
    expect(html).toContain("of 50,000+ history entries");
    expect(html).toContain("page 1 of 1,000");
  });
  it("shows the last page for a page past the end", async () => {
    const html = await render({ page: "9" });
    expect(html).toContain("rows:20");
    expect(html).toContain("101-120 of 120 history entries");
    expect(state.asked).toEqual([9, 3]);
  });
  it("shows the history, not an empty list, for page 2 of a history that fits on one page", async () => {
    state.total = 12;
    const html = await render({ page: "2" });
    expect(html).toContain("rows:12");
  });
});
