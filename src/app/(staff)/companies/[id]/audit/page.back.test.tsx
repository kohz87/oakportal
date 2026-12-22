import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

// Regression: the company audit history had no Back button; it now goes to the company record.
vi.mock("../_components/load-company", () => ({
  loadCompany: async () => ({ ok: true, ctx: {}, view: { company: { name: "ZZ UX TEST Co" } } }),
}));
vi.mock("@/server/audit-history/list-company-history", () => ({ listCompanyHistory: async () => ({ rows: [], total: 0 }) }));
vi.mock("../_components/AuditRowsTable", () => ({ AuditRowsTable: () => null }));

describe("company audit history, Back", () => {
  it("draws a Back button that goes to the company record", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "c1" }), searchParams: Promise.resolve({}) }));
    const back = html.match(/<a\b[^>]*back-link[^>]*>/)?.[0] ?? "";
    expect(back).toContain('href="/companies/c1"');
    expect(html).toContain("Back");
  });
});
