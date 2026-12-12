import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ActivityTab } from "./ActivityTab";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../../../communication/_components/CommunicationLogCard", () => ({ CommunicationLogCard: () => null }));
vi.mock("@/server/audit-history/list-audit-for-company", () => ({ listAuditForCompany: async () => [] }));
vi.mock("@/server/esigning/list-envelopes", () => ({
  listEnvelopes: async () => ({ rows: [{ id: "env1", title: "Share transfer", status: "SENT", sentAt: null }] }),
}));

describe("ActivityTab", () => {
  it("opens the latest envelope with this tab as the way back", async () => {
    const html = renderToStaticMarkup(await ActivityTab({ companyId: "c1", ctx: {} as never }));
    expect(html).toContain('href="/documents/esigning/env1?back=%2Fcompanies%2Fc1%3Ftab%3Dactivity"');
  });
});
