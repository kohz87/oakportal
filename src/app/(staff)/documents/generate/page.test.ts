import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/lib/errors";
import Page from "./page";

const world = vi.hoisted(() => ({ drafts: ["d1", "d2"], bar: null as string | null, companies: [{ id: "c1", name: "ZZ Co", uen: "1" }, { id: "c2", name: "ZZ Two", uen: "2" }] }));
vi.mock("./_components/GeneratePage", () => ({ GeneratePage: () => null }));
vi.mock("./_components/DraftWorkflow", () => ({ DraftWorkflow: () => null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u", workspaceId: "w" }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: null }) }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => world.bar }));
vi.mock("@/server/generation/signing/may-send-for-signing", () => ({ maySendForSigning: async () => true }));
vi.mock("@/server/agreements/may-start-agreement", () => ({ mayStartAgreement: async () => true }));
vi.mock("@/server/generation/find-generation-company", () => ({ findGenerationCompany: async () => null }));
vi.mock("@/server/generation/list-generation-sources", () => ({ listGenerationSources: async () => ({ templates: [], companies: world.companies, presets: [] }) }));
vi.mock("@/server/generation/drafts/find-made-from-draft", () => ({ findMadeFromDraft: async (_ctx: unknown, id: string) => (id === "made" ? "g1" : null) }));
vi.mock("@/server/generation/drafts/get-wizard-draft", () => ({
  getWizardDraft: async (_ctx: unknown, id: string) => {
    if (!world.drafts.includes(id)) throw new NotFoundError("gone");
    return { id, state: {} };
  },
}));

describe("Generate documents, opened from the list or anew", () => {
  const props = async (query: Record<string, string>) => (await Page({ searchParams: Promise.resolve(query) })).props as { asked: string; draft: string | null; resume?: { id: string }; goneHref?: string; documentId?: string };

  it("begins a new batch each time it is asked for, with nothing of a draft", async () => {
    const [one, two] = [await props({}), await props({})];
    expect(one.asked).not.toBe(two.asked);
    expect(one).toMatchObject({ draft: null });
    expect(one.resume).toBeUndefined();
  });

  it("goes on with a draft; one that was made into documents leads to them, and one that is gone to the list", async () => {
    expect(await props({ draft: "d1" })).toMatchObject({ draft: "d1", resume: { id: "d1" }, goneHref: undefined });
    expect((await props({ draft: "made" })).goneHref).toBe("/documents/generate?document=g1");
    expect((await props({ draft: "gone" })).goneHref).toBe("/documents/generated");
  });

  it("opens a made document at the last step", async () => {
    expect(await props({ document: "g1" })).toMatchObject({ documentId: "g1" });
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
