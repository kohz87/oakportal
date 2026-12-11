import { beforeEach, describe, expect, it, vi } from "vitest";
import { discardDraftAction } from "./discard-draft-action";

const nav = vi.hoisted(() => ({ redirect: vi.fn() }));

vi.mock("next/navigation", () => ({ redirect: nav.redirect }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/esigning/discard-envelope-draft", () => ({ discardEnvelopeDraft: vi.fn(async () => undefined) }));
vi.mock("../_lib/revalidate-envelope", () => ({ revalidateEnvelope: vi.fn() }));

function discardForm(next?: string): FormData {
  const form = new FormData();
  form.set("envelopeId", "e1");
  if (next !== undefined) form.set("next", next);
  return form;
}

describe("discardDraftAction", () => {
  beforeEach(() => nav.redirect.mockClear());

  it("returns to the page the person came from", async () => {
    await discardDraftAction({ ok: true }, discardForm("/companies/c1?tab=signing"));
    expect(nav.redirect).toHaveBeenCalledWith("/companies/c1?tab=signing");
  });

  it("returns to the e-signing list when no next address is sent", async () => {
    await discardDraftAction({ ok: true }, discardForm());
    expect(nav.redirect).toHaveBeenCalledWith("/documents/esigning");
  });

  it("refuses an address outside the portal", async () => {
    await discardDraftAction({ ok: true }, discardForm("https://evil.example"));
    expect(nav.redirect).toHaveBeenCalledWith("/documents/esigning");
  });
});
