import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SigningTab } from "./SigningTab";

const state = vi.hoisted(() => ({ total: 1, page: 1 }));
const ROW = vi.hoisted(() => ({ id: "env1", title: "Share transfer", status: "SENT", sentAt: null, signed: 0, total: 1, signers: [] }));
vi.mock("@/server/esigning/list-envelopes", () => ({ listEnvelopes: async (_ctx: unknown, input: { page?: number }) => ({ rows: [ROW], total: state.total, page: input.page ?? 1 }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/esigning/load-envelope-page", () => ({ ENVELOPE_PAGE_SIZE: 50 }));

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

  it("opens an envelope from page 2 with that page as the way back", async () => {
    state.total = 120;
    const html = renderToStaticMarkup(await SigningTab({ companyId: "c1", ctx: {} as never, page: 2 }));
    expect(html).toContain('href="/documents/esigning/env1?back=' + encodeURIComponent("/companies/c1?tab=signing&page=2") + '"');
  });

  it("pages a long list of envelopes and links to the next page of this tab", async () => {
    state.total = 120;
    const html = renderToStaticMarkup(await SigningTab({ companyId: "c1", ctx: {} as never, page: 2 }));
    state.total = 1;
    expect(html).toContain("51-100 of 120 envelopes");
    expect(html).toContain('href="/companies/c1?tab=signing&amp;page=3"');
  });
});
