import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PartialListRow } from "../_lib/partial-rows";
import { PartialsTable } from "./PartialsTable";

vi.mock("../../bin/_components/MoveToBinDialog", () => ({ MoveToBinDialog: () => null }));
vi.mock("../../bin/_components/MoveToBinBar", () => ({ MoveToBinBar: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/setup/partials", useSearchParams: () => new URLSearchParams() }));

describe("PartialsTable", () => {
  it("shows 50 sections a page and a pager", () => {
    const rows: PartialListRow[] = Array.from({ length: 120 }, (_, n) => ({ id: "p" + n, name: "zz_ux_test_" + n, label: "ZZ UX TEST Section " + String(n).padStart(3, "0"), category: "AGREEMENT", updatedAt: new Date("2026-12-01T00:00:00Z"), usedIn: 0 }));
    const html = renderToStaticMarkup(<PartialsTable rows={rows} />);
    expect(html).toContain("1-50 of 120 sections");
    expect(html).toContain("ZZ UX TEST Section 049");
    expect(html).not.toContain("ZZ UX TEST Section 050");
  });

  it("has tick boxes and Select all only for people who may delete, and never the word partial", () => {
    const rows: PartialListRow[] = [{ id: "p1", name: "zz_ux_test", label: "ZZ UX TEST Section", category: "AGREEMENT", updatedAt: new Date("2026-12-01T00:00:00Z"), usedIn: 0 }];
    const html = renderToStaticMarkup(<PartialsTable rows={rows} canDelete />);
    expect(html).toContain('aria-label="Select ZZ UX TEST Section"');
    expect(html).toContain("Select all 1 on this page");
    expect(html.replace(/<[^>]*>/g, "")).not.toMatch(/partial/i);
    expect(renderToStaticMarkup(<PartialsTable rows={rows} />)).not.toContain("checkbox");
  });

  it("shows no pager for a short list", () => {
    const html = renderToStaticMarkup(<PartialsTable rows={[]} />);
    expect(html).not.toContain("Pages");
  });
});
