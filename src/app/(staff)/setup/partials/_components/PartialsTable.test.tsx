import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PartialListRow } from "../_lib/partial-rows";
import { PartialsTable } from "./PartialsTable";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/setup/partials", useSearchParams: () => new URLSearchParams() }));

describe("PartialsTable", () => {
  it("shows 50 partials a page and a pager", () => {
    const rows: PartialListRow[] = Array.from({ length: 120 }, (_, n) => ({ id: "p" + n, name: "zz_ux_test_" + n, label: "ZZ UX TEST Partial " + String(n).padStart(3, "0"), category: "AGREEMENT", updatedAt: new Date("2026-12-01T00:00:00Z"), usedIn: 0 }));
    const html = renderToStaticMarkup(<PartialsTable rows={rows} />);
    expect(html).toContain("1-50 of 120 partials");
    expect(html).toContain("ZZ UX TEST Partial 049");
    expect(html).not.toContain("ZZ UX TEST Partial 050");
  });

  it("shows no pager for a short list", () => {
    const html = renderToStaticMarkup(<PartialsTable rows={[]} />);
    expect(html).not.toContain("Pages");
  });
});
