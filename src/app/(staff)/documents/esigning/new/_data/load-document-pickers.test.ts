import { describe, expect, it, vi } from "vitest";
import { loadDocumentPickers } from "./load-document-pickers";

const grants = vi.hoisted(() => ({ held: [] as string[] }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string, action: string) => grants.held.includes(resource + ":" + action) }));
vi.mock("../../../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [] }));
const ai = vi.hoisted(() => ({ connector: null as { id: string } | null, needsDefault: false }));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: ai.connector, needsDefault: ai.needsDefault }) }));
const world = vi.hoisted(() => ({ members: [] as { id: string; name: string; email: string }[], connector: null as { id: string; values: { driveId?: string; clientsFolder?: string } } | null, findLinks: vi.fn<(args: { where: unknown }) => Promise<unknown[]>>(async () => []) }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => world.connector }));
vi.mock("@/lib/workspace/get-esigning-cc-emails", () => ({ getEsigningCcEmails: async () => ["records@example.com"] }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => world.members }));
const mail = vi.hoisted(() => ({ kind: "outbox" as string | null }));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => (mail.kind ? { kind: mail.kind } : Promise.reject(new Error("unreadable"))) }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ companySharePointFolder: { findMany: world.findLinks } }) }));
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

  it("are named from the clients folder down, so step 4 shows where the signed copies go", async () => {
    world.connector = { id: "c1", values: { clientsFolder: "0. ZZ Client Files" } };
    world.findLinks.mockResolvedValueOnce([{ companyId: "co1", folderName: "ZZ UX TEST Kopi", folderWebUrl: "https://firm.sharepoint.example/sites/zz/Shared%20Documents/0.%20ZZ%20Client%20Files/ZZ%20Group/ZZ%20UX%20TEST%20Kopi" }]);
    expect((await loadDocumentPickers({} as never)).linkedFolders).toEqual({ co1: "0. ZZ Client Files › ZZ Group › ZZ UX TEST Kopi" });
    world.connector = null;
  });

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

  it("offers Always CC only with workspace update", async () => {
    grants.held = ["workspace:update"];
    expect((await loadDocumentPickers({} as never)).canSetAlwaysCc).toBe(true);
    grants.held = ["workspace:read", "esigning:create"];
    expect((await loadDocumentPickers({} as never)).canSetAlwaysCc).toBe(false);
  });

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

describe("download links", () => {
  it("are on when the public base URL is set, as the completion mail decides", async () => {
    const saved = { pub: process.env.APP_PUBLIC_URL, app: process.env.APP_URL };
    try {
      process.env.APP_PUBLIC_URL = "";
      process.env.APP_URL = "";
      expect((await loadDocumentPickers({} as never)).linksOn).toBe(false);
      process.env.APP_PUBLIC_URL = "https://sign.example.com";
      expect((await loadDocumentPickers({} as never)).linksOn).toBe(true);
    } finally {
      if (saved.pub === undefined) delete process.env.APP_PUBLIC_URL; else process.env.APP_PUBLIC_URL = saved.pub;
      if (saved.app === undefined) delete process.env.APP_URL; else process.env.APP_URL = saved.app;
    }
  });
});

describe("the AI connector", () => {
  it("tells whether the person may change connectors", async () => {
    grants.held = [];
    expect((await loadDocumentPickers({} as never)).canSetUpConnectors).toBe(false);
    grants.held = ["connectors:update"];
    expect((await loadDocumentPickers({} as never)).canSetUpConnectors).toBe(true);
    grants.held = [];
  });

  it("is on only when an AI connector is in use", async () => {
    expect((await loadDocumentPickers({} as never)).aiOn).toBe(false);
    ai.connector = { id: "ai1" };
    expect((await loadDocumentPickers({} as never)).aiOn).toBe(true);
    ai.connector = null;
  });

  it("says a default is needed when several are switched on and none is the default", async () => {
    ai.needsDefault = true;
    const pickers = await loadDocumentPickers({} as never);
    expect(pickers.aiOn).toBe(false);
    expect(pickers.aiNeedsDefault).toBe(true);
    ai.needsDefault = false;
    expect((await loadDocumentPickers({} as never)).aiNeedsDefault).toBe(false);
  });
});

describe("whether email is set up", () => {
  it("is off only when mail goes to the local outbox; a way out that cannot be read counts as set up", async () => {
    const off = async () => (await loadDocumentPickers({ userId: "u1" } as never)).mailOff;
    expect(await off()).toBe(true);
    mail.kind = "graph";
    expect(await off()).toBe(false);
    mail.kind = null;
    expect(await off()).toBe(false);
  });
});
