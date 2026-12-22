import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { VaultDocumentsTable } from "./VaultDocumentsTable";
import type { VaultRow } from "./to-vault-rows";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/companies/c1", useSearchParams: () => new URLSearchParams() }));

const row = (n: number): VaultRow => ({ id: "d" + n, name: "ZZ UX TEST file " + String(n).padStart(3, "0"), category: "Treasury", date: "1 Dec 2026", dateMs: n, status: "Filed", statusTone: null, source: "Vault", href: "/documents/vault/d" + n }) as unknown as VaultRow;

describe("VaultDocumentsTable", () => {
  it("shows 50 documents a page with a pager", () => {
    const html = renderToStaticMarkup(<VaultDocumentsTable rows={Array.from({ length: 120 }, (_, n) => row(n))} />);
    expect(html).toContain("1-50 of 120 documents");
    expect(html).toContain("ZZ UX TEST file 049");
    expect(html).not.toContain("ZZ UX TEST file 050");
  });

  // Regression: the heading said "+" while the pager under a cut list read as exact.
  it("marks the pager's total only when rows were left out", () => {
    const rows = Array.from({ length: 120 }, (_, n) => row(n));
    expect(renderToStaticMarkup(<VaultDocumentsTable rows={rows} vaultCut />)).toContain("1-50 of 120+ documents");
    expect(renderToStaticMarkup(<VaultDocumentsTable rows={rows} generatedCut />)).toContain("1-50 of 120+ documents");
    expect(renderToStaticMarkup(<VaultDocumentsTable rows={rows} />)).not.toContain("120+");
  });
});
