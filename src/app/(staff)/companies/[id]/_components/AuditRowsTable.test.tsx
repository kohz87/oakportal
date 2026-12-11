import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/companies/c1/audit", useRouter: () => ({ push() {}, replace() {} }), useSearchParams: () => new URLSearchParams() }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import type { AuditRowInput } from "./audit-row-input";
import { AuditRowsTable } from "./AuditRowsTable";

// Two audit entries at the same minute, so each row must still get its own key and row.
const at = new Date("2026-11-27T15:52:00Z");
const entry = (id: string): AuditRowInput => ({ id, at, action: "COMPANY_UPDATED", kind: "change", summary: "Updated profile of ZZ Test", actorName: "ZZ User", channel: "PORTAL" });

// The audit page passes its kind and the table draws its own chips, so no server-made element sits among the table's children.
describe("AuditRowsTable", () => {
  it("draws its kind chips when given the kind", () => {
    const html = renderToStaticMarkup(<AuditRowsTable rows={[]} kind="docs" />);
    expect(html).toContain('aria-label="Filter the history"');
    expect(html).toContain("Record changes");
    expect(html).toContain("Documents");
  });

  it("draws no chips without a kind", () => {
    expect(renderToStaticMarkup(<AuditRowsTable rows={[]} />)).not.toContain("Filter the history");
  });

  it("renders every row when two share the same time", () => {
    const html = renderToStaticMarkup(<AuditRowsTable rows={[entry("a1"), entry("a2")]} />);
    expect(html).toContain('data-row-id="a1"');
    expect(html).toContain('data-row-id="a2"');
  });
});
