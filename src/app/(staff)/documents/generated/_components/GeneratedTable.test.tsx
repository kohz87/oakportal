import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { formatRelativeDate } from "@/lib/time/format";
import { GeneratedTable } from "./GeneratedTable";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/documents/generated",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
}));
vi.mock("@/components/ui/use-column-visibility", () => ({
  useColumnVisibility: () => [["title", "companyName", "status", "createdByName", "updatedAt", "templateName", "signedAt"], () => {}],
}));

const finalizedAt = new Date("2020-03-03T04:00:00Z");
const row = {
  id: "g1",
  title: "Engagement letter",
  status: "FINALIZED",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  templateName: "Engagement",
  createdByName: "Mei Ling Tan",
  finalizedAt,
  signedAt: null,
  updatedAt: new Date("2020-01-01T04:00:00Z"),
};

function render(rowOverride: Record<string, unknown>) {
  return renderToStaticMarkup(
    <GeneratedTable rows={[{ ...row, ...rowOverride } as never]} sort={{ baseHref: "/documents/generated", presorted: true }} toolbar={null} statusFilter="all" searchText="" />,
  );
}

describe("the generated documents table's signed-on column", () => {
  it("shows a dash, not the finalised date, for a document nobody has signed", () => {
    const html = render({ signedAt: null });
    expect(html).not.toContain(formatRelativeDate(finalizedAt));
    expect(html).toContain("—");
  });

  it("shows when the document was signed", () => {
    const signedAt = new Date("2020-04-09T04:00:00Z");
    const html = render({ signedAt });
    expect(html).toContain(formatRelativeDate(signedAt));
    expect(html).not.toContain(formatRelativeDate(finalizedAt));
  });
});

describe("the generated documents table's tick boxes", () => {
  it("has a box for each document and one for the whole page", () => {
    const html = render({});
    expect(html).toContain('aria-label="Select Engagement letter"');
    expect(html).toContain("Select all 1 on this page");
  });
});

describe("the generated documents table's order", () => {
  it("keeps the order of the rows it is given: the page sorted the whole list before cutting it", () => {
    const html = renderToStaticMarkup(
      <GeneratedTable rows={[{ ...row, id: "g2", title: "Zeta letter" }, { ...row, id: "g3", title: "Alpha letter" }] as never} sort={{ current: { key: "title", dir: "desc" }, baseHref: "/documents/generated", presorted: true }} toolbar={null} statusFilter="all" searchText="" />,
    );
    expect(html.indexOf("Zeta letter")).toBeLessThan(html.indexOf("Alpha letter"));
  });
});
