import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { MappingDto } from "@/server/coa/to-mapping-dto";
import { MappingsPanel } from "./MappingsPanel";

vi.mock("./AddMappingButton", () => ({ AddMappingButton: () => null }));
vi.mock("./MappingRowActions", () => ({ MappingRowActions: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/money/coa", useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) }));

const accounts = [{ id: "a1", code: "1000", name: "Cash" }] as never;
const companies = [{ id: "c1", name: "ZZ UX TEST Kopi" }] as never;
const mapping = (n: number): MappingDto =>
  ({ id: "m" + n, accountId: "a1", companyId: "c1", provider: "XERO", externalCode: String(1000 + n).padStart(4, "0"), externalName: null, syncStatus: null, lastSyncedAt: null }) as unknown as MappingDto;
const many = Array.from({ length: 120 }, (_, n) => mapping(n));

describe("MappingsPanel pages", () => {
  it("shows 50 mappings a page with the pager", () => {
    const html = renderToStaticMarkup(<MappingsPanel mappings={many} accounts={accounts} companies={companies} page={1} />);
    expect(html).toContain("1-50 of 120 mappings");
    expect((html.match(/<tr/g) ?? []).length).toBe(51);
  });

  it("sorts the whole list before cutting a page, and keeps the order in the page links", () => {
    const html = renderToStaticMarkup(<MappingsPanel mappings={many} accounts={accounts} companies={companies} page={3} sort={{ key: "externalCode", dir: "desc" }} />);
    // Descending by code, page 3 holds the last 20: codes 1019 down to 1000.
    expect(html).toContain("101-120 of 120 mappings");
    expect(html).toContain("1019");
    expect(html).toContain("1000");
    expect(html).not.toContain("1020");
    expect(html).toContain("sort=externalCode&amp;dir=desc&amp;page=2");
  });

  // Regression: when the list was cut, the pager's total read as exact.
  it("marks the total only when mappings were left out", () => {
    expect(renderToStaticMarkup(<MappingsPanel mappings={many} accounts={accounts} companies={companies} cut />)).toContain("1-50 of 120+ mappings");
    expect(renderToStaticMarkup(<MappingsPanel mappings={many} accounts={accounts} companies={companies} />)).not.toContain("120+");
  });

  it("shows the last page for a page past the end", () => {
    const html = renderToStaticMarkup(<MappingsPanel mappings={many} accounts={accounts} companies={companies} page={99} />);
    expect(html).toContain("101-120 of 120 mappings");
  });
});
