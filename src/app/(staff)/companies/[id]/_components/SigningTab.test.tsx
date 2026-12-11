import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SigningTab } from "./SigningTab";

vi.mock("@/server/esigning/list-envelopes", () => ({ listEnvelopes: async () => ({ rows: [], total: 0 }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("SigningTab", () => {
  it("carries the company and the way back on New envelope", async () => {
    const id = "3f2b8c1e-9a4d-4e6f-b1a2-7c5d9e0f1a2b";
    const html = renderToStaticMarkup(await SigningTab({ companyId: id, ctx: {} as never }));
    expect(html).toContain(
      'href="/documents/esigning/new?company=' + id + "&amp;back=" + encodeURIComponent("/companies/" + id + "?tab=signing") + '"',
    );
  });
});
