import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SigningTab } from "./SigningTab";

const ROW = vi.hoisted(() => ({ id: "env1", title: "Share transfer", status: "SENT", sentAt: null, signed: 0, total: 1, signers: [] }));
vi.mock("@/server/esigning/list-envelopes", () => ({ listEnvelopes: async () => ({ rows: [ROW], total: 1 }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("SigningTab", () => {
  it("carries the company and the way back on New envelope", async () => {
    const id = "3f2b8c1e-9a4d-4e6f-b1a2-7c5d9e0f1a2b";
    const html = renderToStaticMarkup(await SigningTab({ companyId: id, ctx: {} as never }));
    expect(html).toContain(
      'href="/documents/esigning/new?company=' + id + "&amp;back=" + encodeURIComponent("/companies/" + id + "?tab=signing") + '"',
    );
  });

  it("opens an envelope with this tab as the way back", async () => {
    const html = renderToStaticMarkup(await SigningTab({ companyId: "c1", ctx: {} as never }));
    expect(html).toContain('href="/documents/esigning/env1?back=' + encodeURIComponent("/companies/c1?tab=signing") + '"');
  });
});
