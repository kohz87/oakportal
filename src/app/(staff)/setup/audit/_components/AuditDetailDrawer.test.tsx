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
});
