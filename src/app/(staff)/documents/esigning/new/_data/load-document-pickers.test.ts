import { describe, expect, it, vi } from "vitest";
import { loadDocumentPickers } from "./load-document-pickers";

const grants = vi.hoisted(() => ({ held: [] as string[] }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string, action: string) => grants.held.includes(resource + ":" + action) }));
vi.mock("../../../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [] }));
vi.mock("@/server/generation/list-generated-documents", () => ({ listGeneratedDocuments: async () => [] }));
const world = vi.hoisted(() => ({ members: [] as { id: string; name: string; email: string }[], connector: null as { id: string; values: { driveId?: string } } | null, findLinks: vi.fn<(args: { where: unknown }) => Promise<never[]>>(async () => []) }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => world.connector }));
vi.mock("@/lib/workspace/get-esigning-cc-emails", () => ({ getEsigningCcEmails: async () => ["records@example.com"] }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => world.members }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ companySharePointFolder: { findMany: world.findLinks } }) }));
vi.mock("@/server/vault/list-vault-documents", () => ({
  listVaultDocuments: async () => ({
    rows: [
      { id: "v1", fileName: "Resolution.pdf", originalFileName: "Resolution.pdf", category: null, companyId: null, companyName: null, createdAt: new Date("2026-11-25T03:00:00Z") },
      { id: "v2", fileName: "Resolution.pdf", originalFileName: "Resolution.pdf", category: "CONTRACTS", companyId: null, companyName: null, createdAt: new Date("2026-11-25T03:00:00Z") },
    ],
  }),
}));

describe("the vault document picker's details", () => {
  it("leaves out the category when a file has none, instead of saying Not set", async () => {
    const { vault } = await loadDocumentPickers({} as never);
    expect(vault[0].detail).toBe("25 Nov 2026");
    expect(vault[1].detail).toBe("Contracts · 25 Nov 2026");
  });
});

describe("the always-CC addresses", () => {
  it("come with the pickers, for the workspace of the person", async () => {
    expect((await loadDocumentPickers({} as never)).alwaysCc).toEqual(["records@example.com"]);
  });
});

describe("whether you get a completion copy", () => {
  it("goes by your own address as an active member", async () => {
    const mailed = async () => (await loadDocumentPickers({ userId: "u1" } as never)).senderMailed;
    world.members = [{ id: "u1", name: "Priya Nair", email: "priya@kopi.example" }];
    expect(await mailed()).toBe(true);
    world.members = [{ id: "u1", name: "Priya Nair", email: " " }, { id: "u2", name: "Ng", email: "ng@kopi.example" }];
    expect(await mailed()).toBe(false);
    world.members = [];
    expect(await mailed()).toBe(false);
  });
});

describe("the linked folders", () => {
  const where = async (values: { driveId?: string }) => {
    world.connector = { id: "c1", values };
    world.findLinks.mockClear();
    await loadDocumentPickers({} as never);
    world.connector = null;
    return world.findLinks.mock.calls[0]?.[0].where;
  };

  it("come from the library now set up only, as filing does", async () => {
    expect(await where({ driveId: "drive-2" })).toEqual({ connectorId: "c1", driveId: "drive-2" });
    expect(await where({})).toEqual({ connectorId: "c1" });
  });
});

describe("saving signers to Contacts", () => {
  const flags = async (...held: string[]) => {
    grants.held = held;
    const { canSaveContact, canLinkOfficer } = await loadDocumentPickers({} as never);
    grants.held = [];
    return { canSaveContact, canLinkOfficer };
  };

  it("needs contacts create, and linking an officer also needs companies update", async () => {
    expect(await flags("contacts:create", "companies:update")).toEqual({ canSaveContact: true, canLinkOfficer: true });
    expect(await flags("contacts:create")).toEqual({ canSaveContact: true, canLinkOfficer: false });
    expect(await flags("contacts:read", "companies:update")).toEqual({ canSaveContact: false, canLinkOfficer: false });
  });
});

describe("linking a SharePoint folder and pinning signers from the wizard", () => {
  const flags = async (...held: string[]) => {
    grants.held = held;
    const { canLinkFolder, canPinSigners } = await loadDocumentPickers({} as never);
    grants.held = [];
    return { canLinkFolder, canPinSigners };
  };

  it("offers Link a folder with companies update, and pins with envelopes create plus contacts read", async () => {
    expect(await flags("companies:update", "esigning:create", "contacts:read")).toEqual({ canLinkFolder: true, canPinSigners: true });
    expect(await flags("companies:read", "esigning:create")).toEqual({ canLinkFolder: false, canPinSigners: false });
    expect(await flags("contacts:read")).toEqual({ canLinkFolder: false, canPinSigners: false });
  });
});

describe("the signed-in person", () => {
  it("comes with the pickers by name and email, and is null when not a listed member", async () => {
    world.members = [{ id: "u1", name: "ZZ UX TEST Mei Ling", email: "zz.ux.mei@example.test" }];
    expect((await loadDocumentPickers({ userId: "u1" } as never)).me).toEqual({ name: "ZZ UX TEST Mei Ling", email: "zz.ux.mei@example.test" });
    expect((await loadDocumentPickers({ userId: "u2" } as never)).me).toBeNull();
    world.members = [];
  });
});
