import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/lib/errors";
import Page from "./page";

const world = vi.hoisted(() => ({ drafts: ["d1", "d2"], bar: null as string | null, companies: [{ id: "c1", name: "ZZ Co", uen: "1" }, { id: "c2", name: "ZZ Two", uen: "2" }] }));
vi.mock("./_components/GenerateWizard", () => ({ GenerateWizard: () => null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u", workspaceId: "w" }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: null }) }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => world.bar }));
vi.mock("@/server/generation/signing/may-send-for-signing", () => ({ maySendForSigning: async () => true }));
vi.mock("@/server/generation/find-generation-company", () => ({ findGenerationCompany: async () => null }));
vi.mock("@/server/generation/list-generation-sources", () => ({ listGenerationSources: async () => ({ templates: [], companies: world.companies, presets: [] }) }));
vi.mock("@/server/generation/drafts/list-wizard-drafts", () => ({ listWizardDrafts: async () => ({ drafts: [], older: false }) }));
vi.mock("@/server/generation/drafts/get-wizard-draft", () => ({
  getWizardDraft: async (_ctx: unknown, id: string) => {
    if (!world.drafts.includes(id)) throw new NotFoundError("gone");
    return { id, state: {} };
  },
}));

describe("Generate documents, opened from a saved draft", () => {
  const key = async (query: Record<string, string>) => (await Page({ searchParams: Promise.resolve(query) })).key;

  // Regression: starting the batch deletes its draft and has the page read again; the wizard then began anew, and how the sending went was gone with every way on.
  it("stays the same wizard when the batch has started and its draft is gone", async () => {
    const before = await key({ draft: "d1" });
    world.drafts = ["d2"];
    expect(await key({ draft: "d1" })).toBe(before);
  });

  it("is another one for another draft, and for none", async () => {
    expect(new Set([await key({ draft: "d1" }), await key({ draft: "d2" }), await key({})]).size).toBe(3);
  });
});

describe("Generate documents, with the company somebody works on", () => {
  const props = async (query: Record<string, string>) => (await Page({ searchParams: Promise.resolve(query) })).props as { initialCompanyId?: string; barCompanyId?: string };

  it("takes the one of the link, else that of the top bar as a start", async () => {
    world.bar = "c2";
    expect(await props({ companyId: "c1" })).toMatchObject({ initialCompanyId: "c1" });
    expect((await props({ companyId: "c1" })).barCompanyId).toBeUndefined();
    expect(await props({})).toMatchObject({ barCompanyId: "c2" });
    expect((await props({})).initialCompanyId).toBeUndefined();
    world.bar = null;
    expect((await props({})).barCompanyId).toBeUndefined();
  });
});
