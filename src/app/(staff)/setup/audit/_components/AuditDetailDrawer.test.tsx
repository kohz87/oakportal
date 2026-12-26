import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AuditDetailDrawer } from "./AuditDetailDrawer";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  Drawer: ({ children }: { children: ReactNode }) => children,
}));

const detail = {
  action: "ESIGNING_LINK_COPIED",
  source: "E-signing",
  summary: "Showed the signing link for Mei Ling Tan to staff",
  time: "12 Dec 2026",
  actor: "Siti Rahman",
  resource: "esigning",
  resourceId: null,
  ip: null,
  rows: [],
};

describe("the audit entry drawer", () => {
  it("heads a shown signing link as shown, not copied", () => {
    const html = renderToStaticMarkup(<AuditDetailDrawer detail={detail as never} closeHref="/setup/audit" />);
    expect(html).toContain(">Signing link shown to staff</h2>");
  });

  it("calls a section a section, whatever its stored names say", () => {
    const entry = { ...detail, action: "PARTIAL_UPDATED", resource: "partials", summary: "Saved partial Annual return", rows: [{ path: "sowPartialId", before: "a", after: "b" }] };
    const html = renderToStaticMarkup(<AuditDetailDrawer detail={entry as never} closeHref="/setup/audit" />);
    expect(html).toContain(">Section updated</h2>");
    expect(html).toContain("Saved section Annual return");
    expect(html).toContain("sowSectionId");
    expect(html.replace(/ data-row-id="[^"]*"/g, "")).not.toMatch(/partial/i);
  });
});
